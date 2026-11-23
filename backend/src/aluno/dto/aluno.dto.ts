import { IsUUID } from 'class-validator';

export class CreateMatriculaDto {
  @IsUUID('4', { message: 'ID da turma inválido.' })
  turmaId: string;
}