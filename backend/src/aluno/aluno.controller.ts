import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AlunoService } from './aluno.service';
import { CreateMatriculaDto } from './dto/aluno.dto';

@Controller('aluno')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ALUNO)
export class AlunoController {
  constructor(private readonly alunoService: AlunoService) {}

  private extrairAlunoId(req: any): string {
    const alunoId = req.user?.alunoId;
    if (!alunoId) {
      throw new BadRequestException('Perfil de aluno não vinculado ao usuário.');
    }
    return alunoId;
  }

  @Get('turmas')
  listarOfertaTurmas(
    @Request() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    const alunoId = this.extrairAlunoId(req);
    const paginaAtual = Math.max(1, Number(page) || 1);
    const limiteItens = Math.max(1, Number(limit) || 10);

    return this.alunoService.listarOfertaTurmas(
      alunoId,
      paginaAtual,
      limiteItens,
      search,
    );
  }

  @Get('matriculas')
  listarMinhasMatriculas(@Request() req: any) {
    const alunoId = this.extrairAlunoId(req);
    return this.alunoService.listarMinhasMatriculas(alunoId);
  }

  @Post('matriculas')
  efetivarMatricula(@Request() req: any, @Body() dto: CreateMatriculaDto) {
    const alunoId = this.extrairAlunoId(req);
    return this.alunoService.efetivarMatricula(alunoId, dto.turmaId);
  }

  @Patch('matriculas/:id/cancelar')
  cancelarMatricula(@Request() req: any, @Param('id') id: string) {
    const alunoId = this.extrairAlunoId(req);
    return this.alunoService.cancelarMatricula(alunoId, id);
  }

  @Get('progresso')
  obterProgresso(@Request() req: any) {
    const alunoId = this.extrairAlunoId(req);
    return this.alunoService.obterProgresso(alunoId);
  }
}