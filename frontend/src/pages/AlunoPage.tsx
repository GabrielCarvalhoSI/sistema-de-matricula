import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { formatarHorario } from './SecretariaPage';

type AbaAluno = 'oferta' | 'matriculas';

interface ResumoCategoria {
  exigida: number;
  integralizada: number;
  cursando: number;
  restante: number;
  percentual: number;
}

interface DadosProgresso {
  aluno: {
    id: string;
    nome: string;
    matricula: string;
    curso: {
      id: string;
      codigo: string;
      nome: string;
    };
  };
  excedentePerfilTransferido: number;
  progresso: {
    obrigatoria: ResumoCategoria;
    eletivaPerfil: ResumoCategoria;
    eletivaLivre: ResumoCategoria;
  };
}

function formatarTipoDisciplina(tipo: string) {
  if (tipo === 'OBRIGATORIA') {
    return {
      label: 'Obrigatória',
      classe: 'bg-blue-100 text-blue-800 border-blue-200',
    };
  }
  if (tipo === 'ELETIVA_PERFIL') {
    return {
      label: 'Eletiva de Perfil',
      classe: 'bg-purple-100 text-purple-800 border-purple-200',
    };
  }
  return {
    label: 'Eletiva Livre',
    classe: 'bg-amber-100 text-amber-800 border-amber-200',
  };
}

export function AlunoPage() {
  const { user, logout } = useAuth();
  const [abaAtiva, setAbaAtiva] = useState<AbaAluno>('oferta');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');

  // Dados do progresso
  const [dadosProgresso, setDadosProgresso] = useState<DadosProgresso | null>(null);

  // Dados da oferta de turmas
  const [turmas, setTurmas] = useState<any[]>([]);
  const [buscaInput, setBuscaInput] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [carregandoTurmas, setCarregandoTurmas] = useState(false);

  // Dados das matrículas do aluno
  const [matriculas, setMatriculas] = useState<any[]>([]);

  function extrairErro(err: any) {
    const msg = err.response?.data?.message || 'Erro ao processar solicitação.';
    setErro(Array.isArray(msg) ? msg[0] : msg);
    setMensagem('');
  }

  async function carregarProgressoEMatriculas() {
    try {
      const [resProgresso, resMatriculas] = await Promise.all([
        api.get('/aluno/progresso'),
        api.get('/aluno/matriculas'),
      ]);
      setDadosProgresso(resProgresso.data);
      setMatriculas(resMatriculas.data);
    } catch (err) {
      extrairErro(err);
    }
  }

  async function carregarTurmas(paginaAtual: number, termoBusca: string) {
    setCarregandoTurmas(true);
    try {
      const res = await api.get('/aluno/turmas', {
        params: {
          page: paginaAtual,
          limit: 6,
          search: termoBusca,
        },
      });
      setTurmas(res.data.data);
      setTotalPaginas(res.data.meta.totalPages);
    } catch (err) {
      extrairErro(err);
    } finally {
      setCarregandoTurmas(false);
    }
  }

  useEffect(() => {
    carregarProgressoEMatriculas();
  }, []);

  useEffect(() => {
    carregarTurmas(pagina, buscaAplicada);
  }, [pagina, buscaAplicada]);

  function handleBuscar(e: FormEvent) {
    e.preventDefault();
    setPagina(1);
    setBuscaAplicada(buscaInput);
  }

  async function handleMatricular(turmaId: string) {
    setErro('');
    setMensagem('');
    try {
      await api.post('/aluno/matriculas', { turmaId });
      setMensagem('Matrícula realizada com sucesso.');
      await Promise.all([
        carregarProgressoEMatriculas(),
        carregarTurmas(pagina, buscaAplicada),
      ]);
    } catch (err) {
      extrairErro(err);
    }
  }

  async function handleCancelarMatricula(matriculaId: string) {
    setErro('');
    setMensagem('');
    try {
      await api.patch(`/aluno/matriculas/${matriculaId}/cancelar`);
      setMensagem('Matrícula cancelada com sucesso.');
      await Promise.all([
        carregarProgressoEMatriculas(),
        carregarTurmas(pagina, buscaAplicada),
      ]);
    } catch (err) {
      extrairErro(err);
    }
  }

  const categorias = dadosProgresso
    ? [
        {
          titulo: 'Obrigatórias',
          dados: dadosProgresso.progresso.obrigatoria,
          corBarra: 'bg-blue-600',
        },
        {
          titulo: 'Eletivas de Perfil',
          dados: dadosProgresso.progresso.eletivaPerfil,
          corBarra: 'bg-purple-600',
        },
        {
          titulo: 'Eletivas Livres',
          dados: dadosProgresso.progresso.eletivaLivre,
          corBarra: 'bg-amber-500',
        },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold">Portal do Aluno</h1>
          <p className="text-xs text-slate-300">
            {dadosProgresso
              ? `${dadosProgresso.aluno.nome} • Matrícula: ${dadosProgresso.aluno.matricula} • ${dadosProgresso.aluno.curso.nome}`
              : `Estudante: ${user?.nome}`}
          </p>
        </div>
        <button
          onClick={logout}
          className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-sm font-medium rounded-lg cursor-pointer"
        >
          Sair
        </button>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        {/* PAINEL DE PROGRESSO CURRICULAR */}
        {dadosProgresso && (
          <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="font-semibold text-slate-800">
                Integralização de Carga Horária
              </h2>
              {dadosProgresso.excedentePerfilTransferido > 0 && (
                <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
                  +{dadosProgresso.excedentePerfilTransferido}h excedentes de
                  Perfil aproveitadas em Eletiva Livre
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {categorias.map((cat) => (
                <div
                  key={cat.titulo}
                  className="p-4 rounded-lg border border-slate-200 bg-slate-50"
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-semibold text-slate-700">
                      {cat.titulo}
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      {cat.dados.percentual}%
                    </span>
                  </div>

                  <div className="w-full bg-slate-200 rounded-full h-2.5 mb-3 overflow-hidden">
                    <div
                      className={`${cat.corBarra} h-2.5 rounded-full transition-all`}
                      style={{ width: `${cat.dados.percentual}%` }}
                    />
                  </div>

                  <div className="text-xs text-slate-600 space-y-1">
                    <div className="flex justify-between">
                      <span>Concluída / Exigida:</span>
                      <span className="font-medium text-slate-800">
                        {cat.dados.integralizada}h / {cat.dados.exigida}h
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Em curso (matrículas ativas):</span>
                      <span className="font-medium text-blue-700">
                        {cat.dados.cursando}h
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Restante:</span>
                      <span className="font-medium text-slate-800">
                        {cat.dados.restante}h
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {mensagem && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
            {mensagem}
          </div>
        )}

        {erro && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {erro}
          </div>
        )}

        {/* ABAS DE NAVEGAÇÃO */}
        <div className="flex gap-2">
          <button
            onClick={() => {
              setAbaAtiva('oferta');
              setErro('');
              setMensagem('');
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition ${
              abaAtiva === 'oferta'
                ? 'bg-blue-700 text-white'
                : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
            }`}
          >
            Oferta de Turmas
          </button>
          <button
            onClick={() => {
              setAbaAtiva('matriculas');
              setErro('');
              setMensagem('');
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition ${
              abaAtiva === 'matriculas'
                ? 'bg-blue-700 text-white'
                : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
            }`}
          >
            Minhas Matrículas ({matriculas.filter((m) => m.status === 'ATIVA').length} ativas)
          </button>
        </div>

        {/* ABA 1: OFERTA DE TURMAS */}
        {abaAtiva === 'oferta' && (
          <div className="space-y-4">
            <form
              onSubmit={handleBuscar}
              className="bg-white p-4 rounded-xl border border-slate-200 flex gap-2"
            >
              <input
                type="text"
                value={buscaInput}
                onChange={(e) => setBuscaInput(e.target.value)}
                placeholder="Buscar por código ou nome da disciplina..."
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium rounded-lg cursor-pointer"
              >
                Buscar
              </button>
              {buscaAplicada && (
                <button
                  type="button"
                  onClick={() => {
                    setBuscaInput('');
                    setBuscaAplicada('');
                    setPagina(1);
                  }}
                  className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm rounded-lg cursor-pointer"
                >
                  Limpar
                </button>
              )}
            </form>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="p-3">Disciplina</th>
                    <th className="p-3">Natureza</th>
                    <th className="p-3">Professor</th>
                    <th className="p-3">Horário</th>
                    <th className="p-3">Vagas</th>
                    <th className="p-3 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {carregandoTurmas ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-500">
                        Carregando turmas...
                      </td>
                    </tr>
                  ) : turmas.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-500">
                        Nenhuma turma encontrada.
                      </td>
                    </tr>
                  ) : (
                    turmas.map((turma) => {
                      const badge = formatarTipoDisciplina(turma.tipoDisciplina);
                      const semVagas = turma.vagasDisponiveis <= 0;

                      return (
                        <tr key={turma.id}>
                          <td className="p-3">
                            <div className="font-medium text-slate-800">
                              {turma.disciplina.codigo} - {turma.disciplina.nome}
                            </div>
                            <div className="text-xs text-slate-500">
                              Carga horária: {turma.disciplina.cargaHoraria}h
                            </div>
                          </td>
                          <td className="p-3">
                            <span
                              className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${badge.classe}`}
                            >
                              {badge.label}
                            </span>
                          </td>
                          <td className="p-3">{turma.professor.nome}</td>
                          <td className="p-3">{formatarHorario(turma.horario)}</td>
                          <td className="p-3">
                            <span
                              className={`font-medium ${
                                semVagas ? 'text-red-600' : 'text-slate-800'
                              }`}
                            >
                              {turma.vagasDisponiveis} livres
                            </span>{' '}
                            <span className="text-xs text-slate-400">
                              (de {turma.vagasTotais})
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            {turma.jaMatriculado ? (
                              <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                                Matriculado
                              </span>
                            ) : (
                              <button
                                disabled={semVagas}
                                onClick={() => handleMatricular(turma.id)}
                                className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-xs font-medium rounded-lg cursor-pointer disabled:cursor-not-allowed"
                              >
                                {semVagas ? 'Lotada' : 'Matricular'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* PAGINAÇÃO */}
            <div className="flex items-center justify-between text-sm text-slate-600">
              <span>
                Página {pagina} de {totalPaginas}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={pagina <= 1}
                  onClick={() => setPagina((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  Anterior
                </button>
                <button
                  disabled={pagina >= totalPaginas}
                  onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                  className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  Próxima
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ABA 2: MINHAS MATRÍCULAS */}
        {abaAtiva === 'matriculas' && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="p-3">Disciplina</th>
                  <th className="p-3">Natureza</th>
                  <th className="p-3">Professor</th>
                  <th className="p-3">Horário</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {matriculas.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-slate-500">
                      Você ainda não possui matrículas registradas.
                    </td>
                  </tr>
                ) : (
                  matriculas.map((m) => {
                    const badge = formatarTipoDisciplina(m.tipoDisciplina);
                    const ativa = m.status === 'ATIVA';

                    return (
                      <tr key={m.id}>
                        <td className="p-3 font-medium">
                          {m.turma.disciplina.codigo} - {m.turma.disciplina.nome}
                        </td>
                        <td className="p-3">
                          <span
                            className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${badge.classe}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="p-3">{m.turma.professor.nome}</td>
                        <td className="p-3">{formatarHorario(m.turma.horario)}</td>
                        <td className="p-3">
                          <span
                            className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                              ativa
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {m.status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          {ativa && (
                            <button
                              onClick={() => handleCancelarMatricula(m.id)}
                              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-lg cursor-pointer"
                            >
                              Cancelar
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}