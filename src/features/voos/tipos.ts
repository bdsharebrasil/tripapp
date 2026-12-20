export type StatusVoo = "ATUAL" | "EM_ANDAMENTO" | "PROGRAMADO" | "CONCLUIDO";
export type StatusSincronizacao = "SINCRONIZADO" | "PENDENTE" | "CONFLITO";
export type EstadoItemChecklist =
  | "PENDENTE"
  | "EM_ANDAMENTO"
  | "CONCLUIDO"
  | "NAO_REALIZADO"
  | "NAO_APLICAVEL";

export interface PassageiroPerna {
  nome: string;
  documentoMascarado?: string;
  cotista?: boolean;
}

export interface PernaVoo {
  id: string;
  ordem: number;
  origemIcao: string;
  origemCidade: string;
  destinoIcao: string;
  destinoCidade: string;
  eobtUtc: string;
  duracaoEstimada: string;
  distanciaNm: number;
  rotaSugeridaAisweb: string;
  nivelSugerido?: string;
  alternativaIcao?: string;
  passageiros: PassageiroPerna[];
}

export interface AeronaveVoo {
  matricula: string;
  modelo: string;
  imagemUrl?: string | null;
  tipoIcao?: string;
  categoriaWake?: string;
  velocidadeCruzeiro?: string;
  nivelSugerido?: string;
  horasCelulaAtual?: string | number;
}

export interface TripulanteVoo {
  nome: string;
  funcao: string;
  codigoAnac: string;
  telefone?: string;
}

export interface DocumentoVoo {
  id?: string;
  titulo: string;
  tipo: string;
  atualizadoEm: string;
  disponivelOffline?: boolean;
}

export interface Voo {
  id: string;
  numeroVoo: string;
  ano: number;
  status: StatusVoo;
  clienteCotista: string;
  jornadaInicioPrevisto: string;
  aeronave: AeronaveVoo;
  tripulacao: TripulanteVoo[];
  pernas: PernaVoo[];
  documentos?: DocumentoVoo[];
  observacoes?: string;
}

export interface HotelBriefing {
  nome: string;
  endereco: string;
  telefone: string;
  status: string;
  checkIn: string;
  checkOut: string;
  quartos: string;
  tipoQuarto: string;
  cafeManha: string;
  hospedes: string[];
  observacoes: string;
}

export interface ApoioSoloBriefing {
  hangarNome: string;
  telefone: string;
  hangarStatus: string;
  gpuStatus: string;
  arCondicionadoStatus: string;
  transferStatus: string;
  balizamentoStatus: string;
  observacoes: string;
}

export interface CombustivelBriefing {
  fornecedor: string;
  icao: string;
  contato: string;
  telefone: string;
  precoJetRef: string;
  status: string;
}

export interface BriefingVoo {
  dataEmissao: string;
  despachante: string;
  combustivelBlocoKg: string;
  combustivelViagemKg: string;
  combustivelAlternativaKg: string;
  combustivelReservaKg: string;
  combustivelExtraKg: string;
  ventoMedio: string;
  nivelInicial: string;
  raimStatus: string;
  alternativaIcao: string;
  alternativaDistNm: number;
  alternativaTempo: string;
  alternativaCombKg: string;
  etowKg: number;
  maltowKg: number;
  hotel?: HotelBriefing | null;
  apoioSolo?: ApoioSoloBriefing | null;
  combustivel?: CombustivelBriefing | null;
  itensMelRestricoes: string[];
  notamsResumo: string[];
  observacoesCoordenacao: string;
}

export interface MeteorologiaAerodromo {
  icao: string;
  metar: string;
  taf: string;
  vento: string;
  visibilidade: string;
  qnh: string;
  sigmet?: string | null;
}

export interface ItemChecklistAeronave {
  id: string;
  etapaId: "despachante" | "interno" | "seguranca" | string;
  rotulo: string;
  estado: EstadoItemChecklist;
  observacao: string;
  tipoOleo?: boolean;
}

export interface ChecklistPreVooVoo {
  somenteLeitura: boolean;
  concluidoEm?: string | null;
  etapasConcluidas: string[];
  nivelOleo: string;
  observacoesGerais: string;
  itens: ItemChecklistAeronave[];
}

export interface HorariosRegistro {
  inicioVooUtc?: string;
  inicioVooLocal?: string;
  acionamentoUtc?: string;
  acionamentoLocal?: string;
  decolagemUtc?: string;
  decolagemLocal?: string;
  pousoUtc?: string;
  pousoLocal?: string;
  corteUtc?: string;
  corteLocal?: string;
  statusSync?: StatusSincronizacao;
}

export interface ShareUiState {
  atualizando: boolean;
  sincronizando: boolean;
  online: boolean;
  pendentesSync: number;
  conflitosSync: number;
  notificacoesNaoLidas: number;
  voos: Voo[];
  voosConcluidos: Voo[];
}