export type AerodromoProximo = {
  codigo: string;
  nome: string;
  latitude: number;
  longitude: number;
};

const AERODROMOS: AerodromoProximo[] = [
  {
    codigo: "SBGR",
    nome: "Guarulhos",
    latitude: -23.4356,
    longitude: -46.4731,
  },
  {
    codigo: "SBSP",
    nome: "Congonhas",
    latitude: -23.6261,
    longitude: -46.6564,
  },
  {
    codigo: "SBMT",
    nome: "Campo de Marte",
    latitude: -23.5092,
    longitude: -46.6375,
  },
  { codigo: "SBBR", nome: "Brasília", latitude: -15.8711, longitude: -47.9178 },
  { codigo: "SBGL", nome: "Galeão", latitude: -22.8089, longitude: -43.2436 },
  {
    codigo: "SBRJ",
    nome: "Santos Dumont",
    latitude: -22.9105,
    longitude: -43.1631,
  },
  {
    codigo: "SBKP",
    nome: "Viracopos",
    latitude: -23.0074,
    longitude: -47.1345,
  },
  { codigo: "SBSV", nome: "Salvador", latitude: -12.9086, longitude: -38.3225 },
  { codigo: "SBFZ", nome: "Fortaleza", latitude: -3.7763, longitude: -38.5326 },
  { codigo: "SBRE", nome: "Recife", latitude: -8.1265, longitude: -34.9236 },
  {
    codigo: "SBRF",
    nome: "Recife/Guararapes",
    latitude: -8.1268,
    longitude: -34.9227,
  },
  { codigo: "SBEG", nome: "Manaus", latitude: -3.0386, longitude: -60.0497 },
  { codigo: "SBBE", nome: "Belém", latitude: -1.3792, longitude: -48.4778 },
  {
    codigo: "SBCF",
    nome: "Belo Horizonte",
    latitude: -19.6244,
    longitude: -43.9719,
  },
  { codigo: "SBBH", nome: "Pampulha", latitude: -19.8512, longitude: -43.9506 },
  { codigo: "SBGO", nome: "Goiânia", latitude: -16.6317, longitude: -49.2207 },
  { codigo: "SBCY", nome: "Cuiabá", latitude: -15.6529, longitude: -56.1167 },
  { codigo: "SBMO", nome: "Maceió", latitude: -9.5108, longitude: -35.7917 },
  {
    codigo: "SBJP",
    nome: "João Pessoa",
    latitude: -7.1484,
    longitude: -34.9516,
  },
  { codigo: "SBNT", nome: "Natal", latitude: -5.9114, longitude: -35.2477 },
  {
    codigo: "SBSG",
    nome: "São Gonçalo do Amarante",
    latitude: -5.7681,
    longitude: -35.3606,
  },
  { codigo: "SBCT", nome: "Curitiba", latitude: -25.5285, longitude: -49.1758 },
  {
    codigo: "SBFI",
    nome: "Foz do Iguaçu",
    latitude: -25.5961,
    longitude: -54.4872,
  },
  {
    codigo: "SBNF",
    nome: "Navegantes",
    latitude: -26.8799,
    longitude: -48.6514,
  },
  {
    codigo: "SBFL",
    nome: "Florianópolis",
    latitude: -27.6705,
    longitude: -48.5472,
  },
  {
    codigo: "SBPA",
    nome: "Porto Alegre",
    latitude: -29.9944,
    longitude: -51.1714,
  },
  {
    codigo: "SBSM",
    nome: "Santa Maria",
    latitude: -29.713,
    longitude: -53.6882,
  },
  {
    codigo: "SBRP",
    nome: "Ribeirão Preto",
    latitude: -21.1342,
    longitude: -47.7742,
  },
  {
    codigo: "SBUL",
    nome: "Uberlândia",
    latitude: -18.8836,
    longitude: -48.2253,
  },
  { codigo: "SBVT", nome: "Vitória", latitude: -20.2581, longitude: -40.2864 },
  {
    codigo: "SBCG",
    nome: "Campo Grande",
    latitude: -20.4687,
    longitude: -54.6725,
  },
  {
    codigo: "SBFM",
    nome: "Foz do Iguaçu",
    latitude: -25.5961,
    longitude: -54.4872,
  },
  {
    codigo: "SBPV",
    nome: "Porto Velho",
    latitude: -8.7093,
    longitude: -63.9023,
  },
  {
    codigo: "SBRB",
    nome: "Rio Branco",
    latitude: -9.8689,
    longitude: -67.8981,
  },
  { codigo: "SBMQ", nome: "Macapá", latitude: 0.0507, longitude: -51.0722 },
  { codigo: "SBPJ", nome: "Palmas", latitude: -10.2915, longitude: -48.3568 },
  { codigo: "SBTE", nome: "Teresina", latitude: -5.0599, longitude: -42.8235 },
  { codigo: "SBSL", nome: "São Luís", latitude: -2.5854, longitude: -44.2341 },
  {
    codigo: "SBJU",
    nome: "Juazeiro do Norte",
    latitude: -7.218,
    longitude: -39.2691,
  },
  { codigo: "SBAR", nome: "Aracaju", latitude: -10.984, longitude: -37.0703 },
];

const distanciaKm = (
  latitudeA: number,
  longitudeA: number,
  latitudeB: number,
  longitudeB: number,
) => {
  const radianos = (graus: number) => (graus * Math.PI) / 180;
  const deltaLatitude = radianos(latitudeB - latitudeA);
  const deltaLongitude = radianos(longitudeB - longitudeA);
  const a =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(radianos(latitudeA)) *
      Math.cos(radianos(latitudeB)) *
      Math.sin(deltaLongitude / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
};

export function aerodromoMaisProximo(
  latitude: number,
  longitude: number,
): AerodromoProximo {
  return AERODROMOS.reduce((maisProximo, atual) => {
    const distanciaAtual = distanciaKm(
      latitude,
      longitude,
      atual.latitude,
      atual.longitude,
    );
    const distanciaMaisProxima = distanciaKm(
      latitude,
      longitude,
      maisProximo.latitude,
      maisProximo.longitude,
    );
    return distanciaAtual < distanciaMaisProxima ? atual : maisProximo;
  });
}
