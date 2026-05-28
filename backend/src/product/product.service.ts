// ============================================================================
// PRODUCT SERVICE — copy this file to scaffold ANY new entity.
// Rename: Product -> Car, Room, Book, Patient, Booking, etc.
// ============================================================================
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductService {
  constructor(private prisma: PrismaService) {}

  // ----------------------------------------------------------------------
  // findAll — list + pagination + search + optional date filter.
  // Query example:
  //   /products?page=1&limit=10&search=apple&status=ACTIVE
  //            &fromDate=2026-01-01&toDate=2026-06-30
  // ----------------------------------------------------------------------
  async findAll(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
  }) {
    const page = Number(params.page) || 1;
    const limit = Number(params.limit) || 10;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { description: { contains: params.search, mode: 'insensitive' } },
      ];
    }
    if (params.status) where.status = params.status;
    if (params.fromDate || params.toDate) {
      where.createdAt = {};
      if (params.fromDate) where.createdAt.gte = new Date(params.fromDate);
      if (params.toDate) where.createdAt.lte = new Date(params.toDate);
    }

    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  create(dto: CreateProductDto) {
    return this.prisma.product.create({ data: dto });
  }

  async update(id: number, dto: UpdateProductDto) {
    await this.findOne(id); // 404 if not found
    return this.prisma.product.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.product.delete({ where: { id } });
    return { message: 'Product deleted' };
  }

  // ----------------------------------------------------------------------
  // Bonus: stats used by the dashboard cards (totalProducts, totalValue...).
  // ----------------------------------------------------------------------
  async stats() {
    const [totalProducts, active, outOfStock] = await Promise.all([
      this.prisma.product.count(),
      this.prisma.product.count({ where: { status: 'ACTIVE' } }),
      this.prisma.product.count({ where: { status: 'OUT_OF_STOCK' } }),
    ]);
    const all = await this.prisma.product.findMany({
      select: { price: true, quantity: true },
    });
    const totalValue = all.reduce((sum, p) => sum + p.price * p.quantity, 0);
    return { totalProducts, active, outOfStock, totalValue };
  }
}
