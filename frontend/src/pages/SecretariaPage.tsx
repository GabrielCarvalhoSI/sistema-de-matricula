import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';

type Aba = 'cursos' | 'disciplinas' | 'professores' | 'turmas' | 'alunos';

const HORARIOS = [
  { value: 'SEG_QUA_08_10', label: 'Seg/Qua 08:00 - 10:00' },
  { value: 'SEG_QUA_10_12', label: 'Seg/Qua 10:00 - 12:00' },
  { value: 'SEG_QUA_14_16', label: 'Seg/Qua 14:00 - 16:00' },
  { value: 'SEG_QUA_16_18', label: 'Seg/Qua 16:00 - 18:00' },
  { value: 'TER_QUI_08_10', label: 'Ter/Qui 08:00 - 10:00' },
  { value: 'TER_QUI_10_12', label: 'Ter/Qui 10:00 - 12:00' },
  { value: 'TER_QUI_14_16', label: 'Ter/Qui 14:00 - 16:00' },
  { value: 'TER_QUI_16_18', label: 'Ter/Qui 16:00 - 18:00' },
  { value: 'SEX_08_12', label: 'Sexta 08:00 - 12:00' },
  { value: 'SEX_14_18', label: 'Sexta 14:00 - 18:00' },
];

export function formatarHorario(codigo: string) {
  return HORARIOS.find((h) => h.value === codigo)?.label ?? codigo;
}

export function SecretariaPage() {
  const { user, logout } = useAuth();
  const [abaAtiva, setAbaAtiva] = useState<Aba>('cursos');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');

  // Listas de dados
  const [cursos, setCursos] = useState<any[]>([]);
  const [disciplinas, setDisciplinas] = useState<any[]>([]);
  const [professores, setProfessores] = useState<any[]>([]);
  const [turmas, setTurmas] = useState<any[]>([]);
  const [alunos, setAlunos] = useState<any[]>([]);
  const [estruturaCurso, setEstruturaCurso] = useState<any[]>([]);
  const [cursoFiltroId, setCursoFiltroId] = useState('');

  // Formulário: Curso
  const [cursoCodigo, setCursoCodigo] = useState('');
  const [cursoNome, setCursoNome] = useState('');
  const [chObrigatoriaMin, setChObrigatoriaMin] = useState('2000');
  const [chPerfilMin, setChPerfilMin] = useState('400');
  const [chLivreMin, setChLivreMin] = useState('200');

  // Formulário: Disciplina
  const [discCodigo, setDiscCodigo] = useState('');
  const [discNome, setDiscNome] = useState('');
  const [cargaHoraria, setCargaHoraria] = useState('60');

  // Formulário: Estrutura Curricular
  const [estCursoId, setEstCursoId] = useState('');
  const [estDisciplinaId, setEstDisciplinaId] = useState('');
  const [estTipo, setEstTipo] = useState<'OBRIGATORIA' | 'ELETIVA_PERFIL'>('OBRIGATORIA');

  // Formulário: Professor
  const [profNome, setProfNome] = useState('');
  const [profEmail, setProfEmail] = useState('');

  // Formulário: Turma
  const [turmaDisciplinaId, setTurmaDisciplinaId] = useState('');
  const [turmaProfessorId, setTurmaProfessorId] = useState('');
  const [vagasTotais, setVagasTotais] = useState('30');
  const [horario, setHorario] = useState('SEG_QUA_08_10');

  // Formulário: Aluno
  const [alunoNome, setAlunoNome] = useState('');
  const [alunoMatricula, setAlunoMatricula] = useState('');
  const [alunoCursoId, setAlunoCursoId] = useState('');
  const [alunoUsername, setAlunoUsername] = useState('');
  const [alunoPassword, setAlunoPassword] = useState('');

  function extrairErro(err: any) {
    const msg = err.response?.data?.message || 'Erro ao processar solicitação.';
    setErro(Array.isArray(msg) ? msg[0] : msg);
    setMensagem('');
  }

  async function carregarDados() {
    try {
      const [resCursos, resDisc, resProf, resTurmas, resAlunos] = await Promise.all([
        api.get('/secretaria/cursos'),
        api.get('/secretaria/disciplinas'),
        api.get('/secretaria/professores'),
        api.get('/secretaria/turmas'),
        api.get('/secretaria/alunos'),
      ]);

      setCursos(resCursos.data);
      setDisciplinas(resDisc.data);
      setProfessores(resProf.data);
      setTurmas(resTurmas.data);
      setAlunos(resAlunos.data);

      if (resCursos.data.length > 0) {
        const primeiroCurso = resCursos.data[0].id;
        setEstCursoId((prev) => prev || primeiroCurso);
        setAlunoCursoId((prev) => prev || primeiroCurso);
        setCursoFiltroId((prev) => prev || primeiroCurso);
      }
      if (resDisc.data.length > 0) {
        const primeiraDisc = resDisc.data[0].id;
        setEstDisciplinaId((prev) => prev || primeiraDisc);
        setTurmaDisciplinaId((prev) => prev || primeiraDisc);
      }
      if (resProf.data.length > 0) {
        setTurmaProfessorId((prev) => prev || resProf.data[0].id);
      }
    } catch (err) {
      extrairErro(err);
    }
  }

  useEffect(() => {
    carregarDados();
  }, []);

  useEffect(() => {
    if (!cursoFiltroId) return;
    api
      .get(`/secretaria/cursos/${cursoFiltroId}/estrutura`)
      .then((res) => setEstruturaCurso(res.data))
      .catch(() => setEstruturaCurso([]));
  }, [cursoFiltroId]);

  function trocarAba(novaAba: Aba) {
    setAbaAtiva(novaAba);
    setMensagem('');
    setErro('');
  }

  async function handleCriarCurso(e: FormEvent) {
    e.preventDefault();
    setErro('');
    try {
      await api.post('/secretaria/cursos', {
        codigo: cursoCodigo,
        nome: cursoNome,
        chObrigatoriaMin: Number(chObrigatoriaMin),
        chPerfilMin: Number(chPerfilMin),
        chLivreMin: Number(chLivreMin),
      });
      setCursoCodigo('');
      setCursoNome('');
      setMensagem('Curso cadastrado com sucesso.');
      carregarDados();
    } catch (err) {
      extrairErro(err);
    }
  }

  async function handleCriarDisciplina(e: FormEvent) {
    e.preventDefault();
    setErro('');
    try {
      await api.post('/secretaria/disciplinas', {
        codigo: discCodigo,
        nome: discNome,
        cargaHoraria: Number(cargaHoraria),
      });
      setDiscCodigo('');
      setDiscNome('');
      setMensagem('Disciplina cadastrada com sucesso.');
      carregarDados();
    } catch (err) {
      extrairErro(err);
    }
  }

  async function handleVincularEstrutura(e: FormEvent) {
    e.preventDefault();
    setErro('');
    try {
      await api.post('/secretaria/estruturas', {
        cursoId: estCursoId,
        disciplinaId: estDisciplinaId,
        tipo: estTipo,
      });
      setMensagem('Disciplina vinculada à grade curricular.');
      if (estCursoId === cursoFiltroId) {
        const res = await api.get(`/secretaria/cursos/${cursoFiltroId}/estrutura`);
        setEstruturaCurso(res.data);
      }
    } catch (err) {
      extrairErro(err);
    }
  }

  async function handleCriarProfessor(e: FormEvent) {
    e.preventDefault();
    setErro('');
    try {
      await api.post('/secretaria/professores', {
        nome: profNome,
        email: profEmail,
      });
      setProfNome('');
      setProfEmail('');
      setMensagem('Professor cadastrado com sucesso.');
      carregarDados();
    } catch (err) {
      extrairErro(err);
    }
  }

  async function handleCriarTurma(e: FormEvent) {
    e.preventDefault();
    setErro('');
    try {
      await api.post('/secretaria/turmas', {
        disciplinaId: turmaDisciplinaId,
        professorId: turmaProfessorId,
        vagasTotais: Number(vagasTotais),
        horario,
      });
      setMensagem('Turma ofertada com sucesso.');
      carregarDados();
    } catch (err) {
      extrairErro(err);
    }
  }

  async function handleCriarAluno(e: FormEvent) {
    e.preventDefault();
    setErro('');
    try {
      await api.post('/secretaria/alunos', {
        nome: alunoNome,
        matricula: alunoMatricula,
        cursoId: alunoCursoId,
        username: alunoUsername,
        password: alunoPassword,
      });
      setAlunoNome('');
      setAlunoMatricula('');
      setAlunoUsername('');
      setAlunoPassword('');
      setMensagem('Aluno cadastrado com sucesso.');
      carregarDados();
    } catch (err) {
      extrairErro(err);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold">Painel da Secretaria</h1>
          <p className="text-xs text-slate-300">Usuário: {user?.nome}</p>
        </div>
        <button
          onClick={logout}
          className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-sm font-medium rounded-lg cursor-pointer"
        >
          Sair
        </button>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        <div className="flex flex-wrap gap-2 mb-6">
          {(
            [
              ['cursos', 'Cursos'],
              ['disciplinas', 'Disciplinas e Grade'],
              ['professores', 'Professores'],
              ['turmas', 'Turmas'],
              ['alunos', 'Alunos'],
            ] as [Aba, string][]
          ).map(([chave, rotulo]) => (
            <button
              key={chave}
              onClick={() => trocarAba(chave)}
              className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition ${
                abaAtiva === chave
                  ? 'bg-blue-700 text-white'
                  : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
              }`}
            >
              {rotulo}
            </button>
          ))}
        </div>

        {mensagem && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
            {mensagem}
          </div>
        )}

        {erro && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {erro}
          </div>
        )}

        {/* ABA CURSOS */}
        {abaAtiva === 'cursos' && (
          <div className="space-y-6">
            <form
              onSubmit={handleCriarCurso}
              className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-5 gap-4 items-end"
            >
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Código</label>
                <input
                  required
                  value={cursoCodigo}
                  onChange={(e) => setCursoCodigo(e.target.value)}
                  placeholder="Ex: SI"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Nome do Curso</label>
                <input
                  required
                  value={cursoNome}
                  onChange={(e) => setCursoNome(e.target.value)}
                  placeholder="Ex: Sistemas de Informação"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">CH Obrigatória</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={chObrigatoriaMin}
                  onChange={(e) => setChObrigatoriaMin(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">CH Perfil</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={chPerfilMin}
                    onChange={(e) => setChPerfilMin(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">CH Livre</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={chLivreMin}
                    onChange={(e) => setChLivreMin(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="md:col-span-5 bg-blue-700 hover:bg-blue-800 text-white py-2 px-4 rounded-lg text-sm font-medium cursor-pointer"
              >
                Cadastrar Curso
              </button>
            </form>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="p-3">Código</th>
                    <th className="p-3">Nome</th>
                    <th className="p-3">Obrigatória</th>
                    <th className="p-3">Eletiva Perfil</th>
                    <th className="p-3">Eletiva Livre</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {cursos.map((c) => (
                    <tr key={c.id}>
                      <td className="p-3 font-medium">{c.codigo}</td>
                      <td className="p-3">{c.nome}</td>
                      <td className="p-3">{c.chObrigatoriaMin}h</td>
                      <td className="p-3">{c.chPerfilMin}h</td>
                      <td className="p-3">{c.chLivreMin}h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ABA DISCIPLINAS E GRADE */}
        {abaAtiva === 'disciplinas' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <form
                onSubmit={handleCriarDisciplina}
                className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3"
              >
                <h2 className="font-semibold text-slate-800">Nova Disciplina</h2>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Código</label>
                    <input
                      required
                      value={discCodigo}
                      onChange={(e) => setDiscCodigo(e.target.value)}
                      placeholder="IF968"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">Nome</label>
                    <input
                      required
                      value={discNome}
                      onChange={(e) => setDiscNome(e.target.value)}
                      placeholder="Programação 1"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Carga Horária (h)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={cargaHoraria}
                    onChange={(e) => setCargaHoraria(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-blue-700 hover:bg-blue-800 text-white py-2 rounded-lg text-sm font-medium cursor-pointer"
                >
                  Cadastrar Disciplina
                </button>
              </form>

              <form
                onSubmit={handleVincularEstrutura}
                className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3"
              >
                <h2 className="font-semibold text-slate-800">Vincular à Estrutura Curricular</h2>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Curso</label>
                  <select
                    value={estCursoId}
                    onChange={(e) => setEstCursoId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    {cursos.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.codigo} - {c.nome}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Disciplina</label>
                  <select
                    value={estDisciplinaId}
                    onChange={(e) => setEstDisciplinaId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    {disciplinas.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.codigo} - {d.nome} ({d.cargaHoraria}h)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Natureza no Curso</label>
                  <select
                    value={estTipo}
                    onChange={(e) => setEstTipo(e.target.value as 'OBRIGATORIA' | 'ELETIVA_PERFIL')}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="OBRIGATORIA">Obrigatória</option>
                    <option value="ELETIVA_PERFIL">Eletiva de Perfil</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full bg-slate-800 hover:bg-slate-900 text-white py-2 rounded-lg text-sm font-medium cursor-pointer"
                >
                  Vincular Disciplina
                </button>
              </form>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-slate-800">Grade Curricular do Curso</h3>
                <select
                  value={cursoFiltroId}
                  onChange={(e) => setCursoFiltroId(e.target.value)}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                >
                  {cursos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.codigo} - {c.nome}
                    </option>
                  ))}
                </select>
              </div>
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="p-3">Código</th>
                    <th className="p-3">Disciplina</th>
                    <th className="p-3">Carga Horária</th>
                    <th className="p-3">Tipo na Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {estruturaCurso.map((item) => (
                    <tr key={item.id}>
                      <td className="p-3 font-medium">{item.disciplina.codigo}</td>
                      <td className="p-3">{item.disciplina.nome}</td>
                      <td className="p-3">{item.disciplina.cargaHoraria}h</td>
                      <td className="p-3">{item.tipo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ABA PROFESSORES */}
        {abaAtiva === 'professores' && (
          <div className="space-y-6">
            <form
              onSubmit={handleCriarProfessor}
              className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
            >
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nome</label>
                <input
                  required
                  value={profNome}
                  onChange={(e) => setProfNome(e.target.value)}
                  placeholder="Prof. Carlos Silva"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">E-mail</label>
                <input
                  type="email"
                  required
                  value={profEmail}
                  onChange={(e) => setProfEmail(e.target.value)}
                  placeholder="carlos@cin.ufpe.br"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <button
                type="submit"
                className="bg-blue-700 hover:bg-blue-800 text-white py-2 px-4 rounded-lg text-sm font-medium cursor-pointer"
              >
                Cadastrar Professor
              </button>
            </form>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="p-3">Nome</th>
                    <th className="p-3">E-mail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {professores.map((p) => (
                    <tr key={p.id}>
                      <td className="p-3 font-medium">{p.nome}</td>
                      <td className="p-3">{p.email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ABA TURMAS */}
        {abaAtiva === 'turmas' && (
          <div className="space-y-6">
            <form
              onSubmit={handleCriarTurma}
              className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-5 gap-4 items-end"
            >
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Disciplina</label>
                <select
                  value={turmaDisciplinaId}
                  onChange={(e) => setTurmaDisciplinaId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  {disciplinas.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.codigo} - {d.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Professor</label>
                <select
                  value={turmaProfessorId}
                  onChange={(e) => setTurmaProfessorId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  {professores.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Horário</label>
                <select
                  value={horario}
                  onChange={(e) => setHorario(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  {HORARIOS.map((h) => (
                    <option key={h.value} value={h.value}>
                      {h.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Vagas</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={vagasTotais}
                  onChange={(e) => setVagasTotais(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <button
                type="submit"
                className="md:col-span-5 bg-blue-700 hover:bg-blue-800 text-white py-2 px-4 rounded-lg text-sm font-medium cursor-pointer"
              >
                Abrir Turma
              </button>
            </form>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="p-3">Disciplina</th>
                    <th className="p-3">Professor</th>
                    <th className="p-3">Horário</th>
                    <th className="p-3">Ocupação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {turmas.map((t) => (
                    <tr key={t.id}>
                      <td className="p-3 font-medium">
                        {t.disciplina.codigo} - {t.disciplina.nome}
                      </td>
                      <td className="p-3">{t.professor.nome}</td>
                      <td className="p-3">{formatarHorario(t.horario)}</td>
                      <td className="p-3">
                        {t._count?.matriculas ?? 0} / {t.vagasTotais}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ABA ALUNOS */}
        {abaAtiva === 'alunos' && (
          <div className="space-y-6">
            <form
              onSubmit={handleCriarAluno}
              className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nome Completo</label>
                <input
                  required
                  value={alunoNome}
                  onChange={(e) => setAlunoNome(e.target.value)}
                  placeholder="João Pereira"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Matrícula</label>
                <input
                  required
                  value={alunoMatricula}
                  onChange={(e) => setAlunoMatricula(e.target.value)}
                  placeholder="20261001"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Curso</label>
                <select
                  value={alunoCursoId}
                  onChange={(e) => setAlunoCursoId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  {cursos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.codigo} - {c.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Usuário (Login)</label>
                <input
                  required
                  value={alunoUsername}
                  onChange={(e) => setAlunoUsername(e.target.value)}
                  placeholder="joao.pereira"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Senha (mín. 8, Aa1@)
                </label>
                <input
                  type="password"
                  required
                  value={alunoPassword}
                  onChange={(e) => setAlunoPassword(e.target.value)}
                  placeholder="Senha@123"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full bg-blue-700 hover:bg-blue-800 text-white py-2 px-4 rounded-lg text-sm font-medium cursor-pointer"
                >
                  Cadastrar Aluno
                </button>
              </div>
            </form>

            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="p-3">Nome</th>
                    <th className="p-3">Matrícula</th>
                    <th className="p-3">Curso</th>
                    <th className="p-3">Usuário</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {alunos.map((a) => (
                    <tr key={a.id}>
                      <td className="p-3 font-medium">{a.nome}</td>
                      <td className="p-3">{a.matricula}</td>
                      <td className="p-3">{a.curso?.nome}</td>
                      <td className="p-3">{a.usuario?.username}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}