import {
  HorarioTurma,
  PrismaClient,
  Role,
  StatusHistorico,
  TipoDisciplina,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  await prisma.matricula.deleteMany();
  await prisma.historico.deleteMany();
  await prisma.turma.deleteMany();
  await prisma.estruturaCurricular.deleteMany();
  await prisma.aluno.deleteMany();
  await prisma.usuario.deleteMany();
  await prisma.professor.deleteMany();
  await prisma.disciplina.deleteMany();
  await prisma.curso.deleteMany();

  const senhaHash = await bcrypt.hash('Senha@123', 10);

  // 1. Usuário da Secretaria
  await prisma.usuario.create({
    data: {
      username: 'secretaria',
      password: senhaHash,
      role: Role.SECRETARIA,
    },
  });

  // 2. Cursos
  const cursoCC = await prisma.curso.create({
    data: {
      codigo: 'CC',
      nome: 'Ciência da Computação',
      chObrigatoriaMin: 120,
      chPerfilMin: 60,
      chLivreMin: 60,
    },
  });

  const cursoSI = await prisma.curso.create({
    data: {
      codigo: 'SI',
      nome: 'Sistemas de Informação',
      chObrigatoriaMin: 120,
      chPerfilMin: 60,
      chLivreMin: 60,
    },
  });

  // 3. Disciplinas
  const prog = await prisma.disciplina.create({
    data: { codigo: 'IF668', nome: 'Introdução à Programação', cargaHoraria: 60 },
  });
  const aed = await prisma.disciplina.create({
    data: { codigo: 'IF672', nome: 'Algoritmos e Estruturas de Dados', cargaHoraria: 60 },
  });
  const siFund = await prisma.disciplina.create({
    data: { codigo: 'IF680', nome: 'Fundamentos de Sistemas de Informação', cargaHoraria: 60 },
  });
  const es = await prisma.disciplina.create({
    data: { codigo: 'IF701', nome: 'Engenharia de Software', cargaHoraria: 60 },
  });
  const empreend = await prisma.disciplina.create({
    data: { codigo: 'AD101', nome: 'Empreendedorismo e Inovação', cargaHoraria: 30 },
  });

  // 4. Estruturas Curriculares
  await prisma.estruturaCurricular.createMany({
    data: [
      // Ciência da Computação
      { cursoId: cursoCC.id, disciplinaId: prog.id, tipo: TipoDisciplina.OBRIGATORIA },
      { cursoId: cursoCC.id, disciplinaId: aed.id, tipo: TipoDisciplina.OBRIGATORIA },
      { cursoId: cursoCC.id, disciplinaId: siFund.id, tipo: TipoDisciplina.ELETIVA_PERFIL },
      { cursoId: cursoCC.id, disciplinaId: es.id, tipo: TipoDisciplina.ELETIVA_PERFIL },
      // Sistemas de Informação
      { cursoId: cursoSI.id, disciplinaId: prog.id, tipo: TipoDisciplina.OBRIGATORIA },
      { cursoId: cursoSI.id, disciplinaId: siFund.id, tipo: TipoDisciplina.OBRIGATORIA },
      { cursoId: cursoSI.id, disciplinaId: aed.id, tipo: TipoDisciplina.ELETIVA_PERFIL },
      { cursoId: cursoSI.id, disciplinaId: es.id, tipo: TipoDisciplina.ELETIVA_PERFIL },
      // AD101 não consta em nenhuma grade -> Eletiva Livre para ambos
    ],
  });

  // 5. Alunos e Históricos
  const userMariana = await prisma.usuario.create({
    data: {
      username: 'mariana.cc',
      password: senhaHash,
      role: Role.ALUNO,
      aluno: {
        create: {
          nome: 'Mariana Silva',
          matricula: '2026001',
          cursoId: cursoCC.id,
        },
      },
    },
    include: { aluno: true },
  });

  // Mariana: aprovada em IF668 (60h obrigatória) e reprovada em IF672 (pode cursar novamente)
  await prisma.historico.createMany({
    data: [
      { alunoId: userMariana.aluno!.id, disciplinaId: prog.id, status: StatusHistorico.APROVADO },
      { alunoId: userMariana.aluno!.id, disciplinaId: aed.id, status: StatusHistorico.REPROVADO },
    ],
  });

  const userLucas = await prisma.usuario.create({
    data: {
      username: 'lucas.si',
      password: senhaHash,
      role: Role.ALUNO,
      aluno: {
        create: {
          nome: 'Lucas Oliveira',
          matricula: '2026002',
          cursoId: cursoSI.id,
        },
      },
    },
    include: { aluno: true },
  });

  // Lucas: aprovado em duas eletivas de perfil de 60h (120h total -> 60h preenche perfil e 60h excede para livre)
  await prisma.historico.createMany({
    data: [
      { alunoId: userLucas.aluno!.id, disciplinaId: aed.id, status: StatusHistorico.APROVADO },
      { alunoId: userLucas.aluno!.id, disciplinaId: es.id, status: StatusHistorico.APROVADO },
    ],
  });

  // 6. Professores e Turmas
  const prof1 = await prisma.professor.create({
    data: { nome: 'Dr. Carlos Mendes', email: 'carlos.mendes@universidade.edu.br' },
  });
  const prof2 = await prisma.professor.create({
    data: { nome: 'Dra. Ana Beatriz', email: 'ana.beatriz@universidade.edu.br' },
  });

  await prisma.turma.createMany({
    data: [
      { disciplinaId: prog.id, professorId: prof1.id, vagasTotais: 30, horario: HorarioTurma.SEG_QUA_08_10 },
      { disciplinaId: aed.id, professorId: prof1.id, vagasTotais: 2, horario: HorarioTurma.SEG_QUA_10_12 },
      { disciplinaId: siFund.id, professorId: prof2.id, vagasTotais: 25, horario: HorarioTurma.SEG_QUA_10_12 },
      { disciplinaId: es.id, professorId: prof2.id, vagasTotais: 20, horario: HorarioTurma.TER_QUI_14_16 },
      { disciplinaId: empreend.id, professorId: prof2.id, vagasTotais: 15, horario: HorarioTurma.SEX_08_12 },
    ],
  });

  console.log('Seed executado com sucesso.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });