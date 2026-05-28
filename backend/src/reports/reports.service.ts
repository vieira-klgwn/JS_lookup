// ============================================================================
// REPORTS SERVICE — builds reports between two dates and renders PDFs.
// ============================================================================
// USES pdfkit which is a tiny low-level PDF library:
//   const doc = new PDFDocument()
//   doc.text('Hello')
//   doc.end()
// pdfkit is a Node STREAM, so we collect the chunks into a Buffer and return
// it as a PDF download to the browser.
// ============================================================================
import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  // ---- DASHBOARD STATISTICS --------------------------------------------
  // Returns numbers the dashboard cards show.
  async dashboard() {
    const [users, products, posts, categories] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.product.count(),
      this.prisma.post.count(),
      this.prisma.category.count(),
    ]);

    // Total amount across all posts (e.g. parking total).
    const sum = await this.prisma.post.aggregate({ _sum: { amount: true } });
    const totalAmount = sum._sum.amount || 0;

    // Recent activity counts (last 7 days).
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const newUsers = await this.prisma.user.count({ where: { createdAt: { gte: since } } });
    const newPosts = await this.prisma.post.count({ where: { createdAt: { gte: since } } });

    return { users, products, posts, categories, totalAmount, newUsers, newPosts };
  }

  // ---- BETWEEN-DATE REPORT (returns JSON) ------------------------------
  async between(fromDate: string, toDate: string) {
    const from = new Date(fromDate);
    const to = new Date(toDate);
    const where = { createdAt: { gte: from, lte: to } };

    const [posts, products] = await Promise.all([
      this.prisma.post.findMany({
        where,
        include: { author: { select: { firstName: true, lastName: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.product.findMany({ where, orderBy: { createdAt: 'desc' } }),
    ]);

    const totalAmount = posts.reduce((sum, p) => sum + (p.amount || 0), 0);
    return { from, to, totalAmount, posts, products };
  }

  // ---- PDF EXPORT ------------------------------------------------------
  // Returns a Buffer the controller streams to the browser.
  async exportPdf(fromDate: string, toDate: string): Promise<Buffer> {
    const data = await this.between(fromDate, toDate);

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const chunks: Buffer[] = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // TITLE ----------
      doc.fontSize(20).text('Report', { align: 'center' }).moveDown();
      doc
        .fontSize(11)
        .text(`Period: ${data.from.toDateString()} — ${data.to.toDateString()}`)
        .text(`Total amount: ${data.totalAmount}`)
        .moveDown();

      // POSTS TABLE ----
      doc.fontSize(14).text('Posts', { underline: true }).moveDown(0.5);
      data.posts.forEach((p) => {
        doc
          .fontSize(11)
          .text(`#${p.id} • ${p.title}`)
          .fontSize(9)
          .fillColor('gray')
          .text(
            `${p.status} • amount: ${p.amount} • by ${p.author?.firstName ?? ''} ${p.author?.lastName ?? ''} • ${p.createdAt.toDateString()}`,
          )
          .fillColor('black')
          .moveDown(0.5);
      });
      doc.moveDown();

      // PRODUCTS TABLE -
      doc.fontSize(14).text('Products', { underline: true }).moveDown(0.5);
      data.products.forEach((p) => {
        doc
          .fontSize(11)
          .text(`#${p.id} • ${p.name} — ${p.price} (qty ${p.quantity})`)
          .moveDown(0.3);
      });

      doc.end();
    });
  }

  // ---- TICKET / INVOICE PDF (for a single Post) ------------------------
  async ticketPdf(postId: number): Promise<Buffer> {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      include: { author: true, categories: true },
    });
    if (!post) throw new Error('Post not found');

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 40, size: 'A5' });
      const chunks: Buffer[] = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fontSize(22).text('TICKET / INVOICE', { align: 'center' }).moveDown();
      doc
        .fontSize(12)
        .text(`Ticket #: ${post.id}`)
        .text(`Date: ${post.createdAt.toLocaleString()}`)
        .text(`Status: ${post.status}`)
        .moveDown()
        .text(`Customer: ${post.author.firstName} ${post.author.lastName}`)
        .text(`Email: ${post.author.email}`)
        .moveDown()
        .text(`Title: ${post.title}`)
        .text(`Details: ${post.content}`)
        .moveDown()
        .fontSize(16)
        .text(`TOTAL: ${post.amount}`, { align: 'right' });

      doc.end();
    });
  }
}
