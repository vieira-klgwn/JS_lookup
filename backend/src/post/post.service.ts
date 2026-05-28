// ============================================================================
// POST SERVICE — demonstrates relationships:
//   * 1:N (a post belongs to one author / User)
//   * N:M (a post can have many categories AND vice versa)
// ============================================================================
// HOW PRISMA HANDLES RELATIONSHIPS:
//
//   connect    : attach an existing related record
//                  author: { connect: { id: authorId } }
//
//   create     : create the related record at the same time
//                  author: { create: { email: '...', ... } }
//
//   set        : REPLACE the list (good for N:M updates)
//                  categories: { set: [{ id: 1 }, { id: 2 }] }
//
//   disconnect : remove a relation without deleting the record
//
// We use `include` to ALSO return the related rows (author + categories)
// when listing posts.
// ============================================================================
import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';

@Injectable()
export class PostService {
  constructor(private prisma: PrismaService) {}

  async findAll(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    authorId?: number;
    fromDate?: string;
    toDate?: string;
  }) {
    const page = Number(params.page) || 1;
    const limit = Number(params.limit) || 10;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (params.search) {
      where.OR = [
        { title: { contains: params.search, mode: 'insensitive' } },
        { content: { contains: params.search, mode: 'insensitive' } },
      ];
    }
    if (params.status) where.status = params.status;
    if (params.authorId) where.authorId = params.authorId;
    if (params.fromDate || params.toDate) {
      where.createdAt = {};
      if (params.fromDate) where.createdAt.gte = new Date(params.fromDate);
      if (params.toDate) where.createdAt.lte = new Date(params.toDate);
    }

    const [data, total] = await Promise.all([
      this.prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        // include = return the related objects too. Equivalent of a JOIN.
        include: {
          author: {
            select: { id: true, email: true, firstName: true, lastName: true },
          },
          categories: { select: { id: true, name: true } },
        },
      }),
      this.prisma.post.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number) {
    const post = await this.prisma.post.findUnique({
      where: { id },
      include: {
        author: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
        categories: true,
      },
    });
    if (!post) throw new NotFoundException('Post not found');
    return post;
  }

  // -----------------------------------------------------------------------
  // CREATE — authorId comes from req.user (the logged-in user), not body.
  // -----------------------------------------------------------------------
  async create(dto: CreatePostDto, authorId: number) {
    return this.prisma.post.create({
      data: {
        title: dto.title,
        content: dto.content,
        status: dto.status,
        amount: dto.amount,
        // 1:N — link to the author by id.
        author: { connect: { id: authorId } },
        // N:M — connect existing categories (if any were sent).
        categories: dto.categoryIds?.length
          ? { connect: dto.categoryIds.map((id) => ({ id })) }
          : undefined,
      },
      include: { author: true, categories: true },
    });
  }

  // -----------------------------------------------------------------------
  // UPDATE — owner OR admin can update; otherwise 403.
  // -----------------------------------------------------------------------
  async update(
    id: number,
    dto: UpdatePostDto,
    currentUser: { userId: number; role: string },
  ) {
    const existing = await this.findOne(id);
    if (existing.authorId !== currentUser.userId && currentUser.role !== 'ADMIN') {
      throw new ForbiddenException('You can only edit your own posts');
    }

    return this.prisma.post.update({
      where: { id },
      data: {
        title: dto.title,
        content: dto.content,
        status: dto.status,
        amount: dto.amount,
        // For N:M updates, `set` REPLACES the entire list.
        categories: dto.categoryIds
          ? { set: dto.categoryIds.map((cid) => ({ id: cid })) }
          : undefined,
      },
      include: { author: true, categories: true },
    });
  }

  async remove(id: number, currentUser: { userId: number; role: string }) {
    const existing = await this.findOne(id);
    if (existing.authorId !== currentUser.userId && currentUser.role !== 'ADMIN') {
      throw new ForbiddenException('You can only delete your own posts');
    }
    await this.prisma.post.delete({ where: { id } });
    return { message: 'Post deleted' };
  }
}
