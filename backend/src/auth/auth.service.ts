import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    // 1. Busca o usuário no banco e traz o vínculo com Aluno (caso exista)
    const usuario = await this.prisma.usuario.findUnique({
      where: { username: dto.username },
      include: { aluno: true },
    });

    if (!usuario) {
      throw new UnauthorizedException('Usuário ou senha inválidos.');
    }

    // 2. Compara a senha digitada com o hash salvo no banco
    const senhaValida = await bcrypt.compare(dto.password, usuario.password);

    if (!senhaValida) {
      throw new UnauthorizedException('Usuário ou senha inválidos.');
    }

    // 3. Dados que ficarão armazenados dentro do token JWT
    const payload = {
      sub: usuario.id,
      username: usuario.username,
      role: usuario.role,
      alunoId: usuario.aluno?.id ?? null,
    };

    // 4. Gera o token JWT e retorna junto com os dados do usuário
    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        id: usuario.id,
        username: usuario.username,
        role: usuario.role,
        alunoId: usuario.aluno?.id ?? null,
        nome: usuario.aluno?.nome ?? 'Secretaria Acadêmica',
      },
    };
  }
}