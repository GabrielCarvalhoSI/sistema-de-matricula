import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import {
  CreateAlunoDto,
  CreateCursoDto,
  CreateDisciplinaDto,
  CreateEstruturaDto,
  CreateProfessorDto,
  CreateTurmaDto,
} from './dto/secretaria.dto';
import { SecretariaService } from './secretaria.service';

@Controller('secretaria')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SECRETARIA)
export class SecretariaController {
  constructor(private readonly secretariaService: SecretariaService) {}

  @Post('cursos')
  criarCurso(@Body() dto: CreateCursoDto) {
    return this.secretariaService.criarCurso(dto);
  }

  @Get('cursos')
  listarCursos() {
    return this.secretariaService.listarCursos();
  }

  @Post('disciplinas')
  criarDisciplina(@Body() dto: CreateDisciplinaDto) {
    return this.secretariaService.criarDisciplina(dto);
  }

  @Get('disciplinas')
  listarDisciplinas() {
    return this.secretariaService.listarDisciplinas();
  }

  @Post('estruturas')
  vincularDisciplinaCurso(@Body() dto: CreateEstruturaDto) {
    return this.secretariaService.vincularDisciplinaCurso(dto);
  }

  @Get('cursos/:cursoId/estrutura')
  listarEstruturaCurso(@Param('cursoId') cursoId: string) {
    return this.secretariaService.listarEstruturaCurso(cursoId);
  }

  @Post('professores')
  criarProfessor(@Body() dto: CreateProfessorDto) {
    return this.secretariaService.criarProfessor(dto);
  }

  @Get('professores')
  listarProfessores() {
    return this.secretariaService.listarProfessores();
  }

  @Post('turmas')
  criarTurma(@Body() dto: CreateTurmaDto) {
    return this.secretariaService.criarTurma(dto);
  }

  @Get('turmas')
  listarTurmas() {
    return this.secretariaService.listarTurmas();
  }

  @Post('alunos')
  criarAluno(@Body() dto: CreateAlunoDto) {
    return this.secretariaService.criarAluno(dto);
  }

  @Get('alunos')
  listarAlunos() {
    return this.secretariaService.listarAlunos();
  }
}