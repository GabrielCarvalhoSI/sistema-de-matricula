import {
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  IsUUID,
  Matches,
  Min,
  MinLength,
} from 'class-validator';
import { HorarioTurma, TipoDisciplina } from '@prisma/client';

export class CreateCursoDto {
  @IsString()
  @IsNotEmpty({ message: 'O código do curso é obrigatório.' })
  codigo: string;

  @IsString()
  @IsNotEmpty({ message: 'O nome do curso é obrigatório.' })
  nome: string;

  @IsInt()
  @Min(0)
  chObrigatoriaMin: number;

  @IsInt()
  @Min(0)
  chPerfilMin: number;

  @IsInt()
  @Min(0)
  chLivreMin: number;
}

export class CreateDisciplinaDto {
  @IsString()
  @IsNotEmpty({ message: 'O código da disciplina é obrigatório.' })
  codigo: string;

  @IsString()
  @IsNotEmpty({ message: 'O nome da disciplina é obrigatório.' })
  nome: string;

  @IsInt()
  @Min(1, { message: 'A carga horária deve ser maior que zero.' })
  cargaHoraria: number;
}

export class CreateEstruturaDto {
  @IsUUID('4', { message: 'ID do curso inválido.' })
  cursoId: string;

  @IsUUID('4', { message: 'ID da disciplina inválido.' })
  disciplinaId: string;

  @IsEnum(TipoDisciplina, {
    message: 'O tipo deve ser OBRIGATORIA ou ELETIVA_PERFIL.',
  })
  tipo: TipoDisciplina;
}

export class CreateProfessorDto {
  @IsString()
  @IsNotEmpty({ message: 'O nome do professor é obrigatório.' })
  nome: string;

  @IsEmail({}, { message: 'Informe um e-mail válido.' })
  email: string;
}

export class CreateTurmaDto {
  @IsUUID('4', { message: 'ID da disciplina inválido.' })
  disciplinaId: string;

  @IsUUID('4', { message: 'ID do professor inválido.' })
  professorId: string;

  @IsInt()
  @Min(1, { message: 'A turma deve ter pelo menos 1 vaga.' })
  vagasTotais: number;

  @IsEnum(HorarioTurma, { message: 'Horário de turma inválido.' })
  horario: HorarioTurma;
}

export class CreateAlunoDto {
  @IsString()
  @IsNotEmpty({ message: 'O nome do aluno é obrigatório.' })
  nome: string;

  @IsString()
  @IsNotEmpty({ message: 'A matrícula é obrigatória.' })
  matricula: string;

  @IsUUID('4', { message: 'ID do curso inválido.' })
  cursoId: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-zA-Z0-9._-]+$/, {
    message:
      'O username deve conter apenas letras, números, ponto, traço ou sublinhado.',
  })
  username: string;

  @IsString()
  @MinLength(8, { message: 'A senha deve ter no mínimo 8 caracteres.' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).+$/, {
    message:
      'A senha deve conter letra maiúscula, minúscula, número e caractere especial.',
  })
  password: string;
}