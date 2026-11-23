export type Role = 'SECRETARIA' | 'ALUNO';

export interface User {
  id: string;
  username: string;
  role: Role;
  alunoId: string | null;
  nome: string;
}