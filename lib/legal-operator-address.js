// Postal address explicitly authorized for legal notices only.
// Do not import into profiles, scans, advice, billing or analytics payloads.
export const LEGAL_OPERATOR_ADDRESS="7, chemin du 19 mars 1962, 81600 Fénols, France";
export const LEGAL_OPERATOR_ADDRESS_LABELS=Object.freeze({
  fr:"Adresse de l’éditeur / exploitant EI",
  "en-GB":"Publisher / sole trader’s business address",
  "en-US":"Publisher / sole proprietor’s business address",
  es:"Dirección del editor / empresario individual",
  it:"Indirizzo dell’editore / imprenditore individuale",
  de:"Anschrift des Herausgebers / Einzelunternehmers",
  pt:"Endereço do editor / empresário em nome individual",
  nl:"Adres van de uitgever / eenmanszaak",
  zh:"发行方／个体经营者地址",
  ja:"発行者・個人事業主の住所",
  ru:"Адрес издателя / индивидуального предпринимателя",
  ar:"عنوان الناشر / صاحب النشاط الفردي",
  pl:"Adres wydawcy / przedsiębiorcy indywidualnego",
  tr:"Yayıncının / şahıs işletmesinin adresi",
  ko:"발행자 / 개인사업자 주소",
  vi:"Địa chỉ nhà phát hành / chủ doanh nghiệp tư nhân",
  th:"ที่อยู่ผู้เผยแพร่ / ผู้ประกอบการรายบุคคล",
  id:"Alamat penerbit / pemilik usaha perseorangan",
  uk:"Адреса видавця / фізичної особи-підприємця",
  ro:"Adresa editorului / întreprinzătorului individual",
  el:"Διεύθυνση εκδότη / ατομικού επιχειρηματία",
  cs:"Adresa vydavatele / podnikající fyzické osoby",
  sv:"Utgivarens / den enskilda näringsidkarens adress"
});
export function legalOperatorAddressCopy(locale){
  if(!Object.hasOwn(LEGAL_OPERATOR_ADDRESS_LABELS,locale))throw new RangeError("Unsupported legal address locale");
  return `${LEGAL_OPERATOR_ADDRESS_LABELS[locale]} : <bdi dir="ltr">${LEGAL_OPERATOR_ADDRESS}</bdi>.`;
}
