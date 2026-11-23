import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateAlunoDto,
  CreateCursoDto,
  CreateDisciplinaDto,
  CreateEstruturaDto,
  CreateProfessorDto,
  CreateTurmaDto,
} from './dto/secretaria.dto';

@Injectable()
export class SecretariaService {
  constructor(private readonly prisma: PrismaService) {}

  // --- CURSOS ---
  async criarCurso(dto: CreateCursoDto) {
    const existente = await this.prisma.curso.findUnique({
      where: { codigo: dto.codigo },
    });
    if (existente) {
      throw new ConflictException('Já existe um curso com este código.');
    }

    return this.prisma.curso.create({ data: dto });
  }

  async listarCursos() {
    return this.prisma.curso.findMany({
      orderBy: { nome: 'asc' },
    });
  }

  // --- DISCIPLINAS E ESTRUTURA CURRICULAR ---
  async criarDisciplina(dto: CreateDisciplinaDto) {
    const existente = await this.prisma.disciplina.findUnique({
      where: { codigo: dto.codigo },
    });
    if (existente) {
      throw new ConflictException('Já existe uma disciplina com este código.');
    }

    return this.prisma.disciplina.create({ data: dto });
  }

  async listarDisciplinas() {
    return this.prisma.disciplina.findMany({
      orderBy: { nome: 'asc' },
    });
  }

  async vincularDisciplinaCurso(dto: CreateEstruturaDto) {
    const curso = await this.prisma.curso.findUnique({
      where: { id: dto.cursoId },
    });
    if (!curso) {
      throw new NotFoundException('Curso não encontrado.');
    }

    const disciplina = await this.prisma.disciplina.findUnique({
      where: { id: dto.disciplinaId },
    });
    if (!disciplina) {
      throw new NotFoundException('Disciplina não encontrada.');
    }

    const vinculoExistente = await this.prisma.estruturaCurricular.findUnique({
      where: {
        cursoId_disciplinaId: {
          cursoId: dto.cursoId,
          disciplinaId: dto.disciplinaId,
        },
      },
    });
    if (vinculoExistente) {
      throw new ConflictException(
        'Esta disciplina já está vinculada à grade deste curso.',
      );
    }

    return this.prisma.estruturaCurricular.create({
      data: dto,
      include: { curso: true, disciplina: true },
    });
  }

  async listarEstruturaCurso(cursoId: string) {
    return this.prisma.estruturaCurricular.findMany({
      where: { cursoId },
      include: { disciplina: true },
    });
  }

  // --- PROFESSORES ---
  async criarProfessor(dto: CreateProfessorDto) {
    const existente = await this.prisma.professor.findUnique({
      where: { email: dto.email },
    });
    if (existente) {
      throw new ConflictException('Já existe um professor com este e-mail.');
    }

    return this.prisma.professor.create({ data: dto });
  }

  async listarProfessores() {
    return this.prisma.professor.findMany({
      orderBy: { nome: 'asc' },
    });
  }

  // --- TURMAS ---
  async criarTurma(dto: CreateTurmaDto) {
    const disciplina = await this.prisma.disciplina.findUnique({
      where: { id: dto.disciplinaId },
    });
    if (!disciplina) {
      throw new NotFoundException('Disciplina não encontrada.');
    }

    const professor = await this.prisma.professor.findUnique({
      where: { id: dto.professorId },
    });
    if (!professor) {
      throw new NotFoundException('Professor não encontrado.');
    }

    return this.prisma.turma.create({
      data: dto,
      include: { disciplina: true, professor: true },
    });
  }

  async listarTurmas() {
    return this.prisma.turma.findMany({
      include: {
        disciplina: true,
        professor: true,
        _count: {
          select: {
            matriculas: { where: { status: 'ATIVA' } },
          },
        },
      },
    });
  }

  // --- ALUNOS ---
  async criarAluno(dto: CreateAlunoDto) {
    const curso = await this.prisma.curso.findUnique({
      where: { id: dto.cursoId },
    });
    if (!curso) {
      throw new NotFoundException('Curso não encontrado.');
    }

    const usuarioExistente = await this.prisma.usuario.findUnique({
      where: { username: dto.username },
    });
    if (usuarioExistente) {
      throw new ConflictException('Este nome de usuário já está em uso.');
    }

    const matriculaExistente = await this.prisma.aluno.findUnique({
      where: { matricula: dto.matricula },
    });
    if (matriculaExistente) {
      throw new ConflictException('Esta matrícula já está cadastrada.');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    return this.prisma.usuario.create({
      data: {
        username: dto.username,
        password: hashedPassword,
        role: Role.ALUNO,
        aluno: {
          create: {
            nome: dto.nome,
            matricula: dto.matricula,
            cursoId: dto.cursoId,
          },
        },
      },
      select: {
        id: true,
        username: true,
        role: true,
        aluno: {
          include: { curso: true },
        },
      },
    });
  }

  async listarAlunos() {
    return this.prisma.aluno.findMany({
      include: {
        curso: true,
        usuario: {
          select: {
            id: true,
            username: true,
            role: true,
          },
        },
      },
      orderBy: { nome: 'asc' },
    });
  }
}