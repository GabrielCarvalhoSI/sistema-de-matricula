import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TipoDisciplina } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AlunoService {
  constructor(private readonly prisma: PrismaService) {}

  private async obterAlunoComGrade(alunoId: string) {
    const aluno = await this.prisma.aluno.findUnique({
      where: { id: alunoId },
      include: {
        curso: {
          include: { estruturas: true },
        },
      },
    });

    if (!aluno) {
      throw new NotFoundException('Aluno não encontrado.');
    }

    const mapaGrade = new Map<string, TipoDisciplina>();
    for (const item of aluno.curso.estruturas) {
      mapaGrade.set(item.disciplinaId, item.tipo);
    }

    return { aluno, mapaGrade };
  }

  // --- 1. LISTAR OFERTA DE TURMAS ---
  async listarOfertaTurmas(
    alunoId: string,
    page = 1,
    limit = 10,
    search = '',
  ) {
    const { mapaGrade } = await this.obterAlunoComGrade(alunoId);

    const filtroBusca = search.trim()
      ? {
          disciplina: {
            OR: [
              { nome: { contains: search.trim(), mode: 'insensitive' as const } },
              { codigo: { contains: search.trim(), mode: 'insensitive' as const } },
            ],
          },
        }
      : {};

    const total = await this.prisma.turma.count({ where: filtroBusca });

    const turmas = await this.prisma.turma.findMany({
      where: filtroBusca,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        disciplina: true,
        professor: true,
        matriculas: {
          where: { status: 'ATIVA' },
          select: { id: true, alunoId: true },
        },
      },
      orderBy: { disciplina: { nome: 'asc' } },
    });

    const dados = turmas.map((turma) => {
      const vagasOcupadas = turma.matriculas.length;
      const vagasDisponiveis = Math.max(0, turma.vagasTotais - vagasOcupadas);
      const tipoDisciplina =
        mapaGrade.get(turma.disciplinaId) ?? 'ELETIVA_LIVRE';
      const jaMatriculado = turma.matriculas.some(
        (m) => m.alunoId === alunoId,
      );

      return {
        id: turma.id,
        horario: turma.horario,
        vagasTotais: turma.vagasTotais,
        vagasOcupadas,
        vagasDisponiveis,
        tipoDisciplina,
        jaMatriculado,
        disciplina: turma.disciplina,
        professor: turma.professor,
      };
    });

    return {
      data: dados,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  // --- 2. LISTAR MINHAS MATRÍCULAS ---
  async listarMinhasMatriculas(alunoId: string) {
    const { mapaGrade } = await this.obterAlunoComGrade(alunoId);

    const matriculas = await this.prisma.matricula.findMany({
      where: { alunoId },
      include: {
        turma: {
          include: {
            disciplina: true,
            professor: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return matriculas.map((matricula) => ({
      ...matricula,
      tipoDisciplina:
        mapaGrade.get(matricula.turma.disciplinaId) ?? 'ELETIVA_LIVRE',
    }));
  }

  // --- 3. EFETIVAR MATRÍCULA ---
  async efetivarMatricula(alunoId: string, turmaId: string) {
    return this.prisma.$transaction(async (tx) => {
      const turma = await tx.turma.findUnique({
        where: { id: turmaId },
        include: {
          disciplina: true,
          matriculas: { where: { status: 'ATIVA' } },
        },
      });

      if (!turma) {
        throw new NotFoundException('Turma não encontrada.');
      }

      if (turma.matriculas.length >= turma.vagasTotais) {
        throw new BadRequestException('Não há vagas disponíveis nesta turma.');
      }

      const jaAprovado = await tx.historico.findFirst({
        where: {
          alunoId,
          disciplinaId: turma.disciplinaId,
          status: 'APROVADO',
        },
      });

      if (jaAprovado) {
        throw new BadRequestException(
          'Você já possui aprovação nesta disciplina.',
        );
      }

      const matriculasAtivas = await tx.matricula.findMany({
        where: { alunoId, status: 'ATIVA' },
        include: { turma: true },
      });

      for (const item of matriculasAtivas) {
        if (item.turma.disciplinaId === turma.disciplinaId) {
          throw new ConflictException(
            'Você já possui matrícula ativa nesta disciplina.',
          );
        }

        if (item.turma.horario === turma.horario) {
          throw new ConflictException(
            'Choque de horário com outra turma já matriculada.',
          );
        }
      }

      return tx.matricula.create({
        data: {
          alunoId,
          turmaId,
          status: 'ATIVA',
        },
        include: {
          turma: {
            include: { disciplina: true, professor: true },
          },
        },
      });
    });
  }

  // --- 4. CANCELAR MATRÍCULA ---
  async cancelarMatricula(alunoId: string, matriculaId: string) {
    const matricula = await this.prisma.matricula.findUnique({
      where: { id: matriculaId },
    });

    if (!matricula) {
      throw new NotFoundException('Matrícula não encontrada.');
    }

    if (matricula.alunoId !== alunoId) {
      throw new ForbiddenException(
        'Você não tem permissão para cancelar esta matrícula.',
      );
    }

    if (matricula.status === 'CANCELADA') {
      throw new BadRequestException('Esta matrícula já foi cancelada.');
    }

    return this.prisma.matricula.update({
      where: { id: matriculaId },
      data: { status: 'CANCELADA' },
    });
  }

  // --- 5. PROGRESSO CURRICULAR ---
  async obterProgresso(alunoId: string) {
    const { aluno, mapaGrade } = await this.obterAlunoComGrade(alunoId);

    const aprovados = await this.prisma.historico.findMany({
      where: { alunoId, status: 'APROVADO' },
      include: { disciplina: true },
    });

    const ativas = await this.prisma.matricula.findMany({
      where: { alunoId, status: 'ATIVA' },
      include: {
        turma: { include: { disciplina: true } },
      },
    });

    const concluida = {
      OBRIGATORIA: 0,
      ELETIVA_PERFIL: 0,
      ELETIVA_LIVRE: 0,
    };

    const emCurso = {
      OBRIGATORIA: 0,
      ELETIVA_PERFIL: 0,
      ELETIVA_LIVRE: 0,
    };

    for (const item of aprovados) {
      const tipo = mapaGrade.get(item.disciplinaId) ?? 'ELETIVA_LIVRE';
      concluida[tipo] += item.disciplina.cargaHoraria;
    }

    for (const item of ativas) {
      const tipo = mapaGrade.get(item.turma.disciplinaId) ?? 'ELETIVA_LIVRE';
      emCurso[tipo] += item.turma.disciplina.cargaHoraria;
    }

    // Regra de transbordo de horas excedentes de Perfil para Livre
    const excedentePerfil = Math.max(
      0,
      concluida.ELETIVA_PERFIL - aluno.curso.chPerfilMin,
    );
    const perfilAproveitada = Math.min(
      concluida.ELETIVA_PERFIL,
      aluno.curso.chPerfilMin,
    );
    const livreTotal = concluida.ELETIVA_LIVRE + excedentePerfil;

    const montarResumo = (
      exigida: number,
      integralizada: number,
      cursando: number,
    ) => {
      const restante = Math.max(0, exigida - integralizada);
      const percentual =
        exigida > 0
          ? Math.min(100, Math.round((integralizada / exigida) * 100))
          : 100;

      return {
        exigida,
        integralizada,
        cursando,
        restante,
        percentual,
      };
    };

    return {
      aluno: {
        id: aluno.id,
        nome: aluno.nome,
        matricula: aluno.matricula,
        curso: {
          id: aluno.curso.id,
          codigo: aluno.curso.codigo,
          nome: aluno.curso.nome,
        },
      },
      excedentePerfilTransferido: excedentePerfil,
      progresso: {
        obrigatoria: montarResumo(
          aluno.curso.chObrigatoriaMin,
          concluida.OBRIGATORIA,
          emCurso.OBRIGATORIA,
        ),
        eletivaPerfil: montarResumo(
          aluno.curso.chPerfilMin,
          perfilAproveitada,
          emCurso.ELETIVA_PERFIL,
        ),
        eletivaLivre: montarResumo(
          aluno.curso.chLivreMin,
          livreTotal,
          emCurso.ELETIVA_LIVRE,
        ),
      },
    };
  }
}