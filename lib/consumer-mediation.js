import {PUBLIC_LEGAL_NOTICE_URL,publicOfferCopy} from "./public-offer.js";
// Public mediation clause supplied and expressly approved by the proprietor.
// Membership documents, account identifiers and certificates must not be stored here.
export const CM2C_URL="https://www.cm2c.net/declarer-un-litige.php";
export const CM2C_FRENCH_TEXT="Conformément aux dispositions du Code de la consommation concernant le processus de médiation des litiges de la consommation, après nous avoir sollicités et à défaut de réponse vous satisfaisant, vous avez la possibilité de recourir gratuitement à une procédure de médiation de la consommation auprès de : CM2C, 49 rue de Ponthieu, 75008 Paris, tél. 01 89 47 00 14, https://www.cm2c.net/declarer-un-litige.php";
const contacts="CM2C, 49 rue de Ponthieu, 75008 Paris";
export const MEDIATION_TEXT=Object.freeze({
  fr:CM2C_FRENCH_TEXT,
  "en-GB":`Under the provisions of the French Consumer Code governing consumer dispute mediation, after contacting us and if our response does not satisfy you, you may use a free consumer mediation procedure through: ${contacts}, tel. 01 89 47 00 14, ${CM2C_URL}`,
  "en-US":`Under the provisions of the French Consumer Code governing consumer dispute mediation, after contacting us and if our response does not satisfy you, you may use a free consumer mediation procedure through: ${contacts}, tel. 01 89 47 00 14, ${CM2C_URL}`,
  es:`Conforme a las disposiciones del Código de Consumo francés relativas a la mediación de litigios de consumo, después de contactar con nosotros y si nuestra respuesta no le satisface, puede recurrir gratuitamente a un procedimiento de mediación de consumo ante: ${contacts}, tel. 01 89 47 00 14, ${CM2C_URL}`,
  it:`Ai sensi delle disposizioni del Codice del consumo francese sulla mediazione delle controversie di consumo, dopo averci contattato e se la nostra risposta non la soddisfa, può ricorrere gratuitamente a una procedura di mediazione dei consumatori presso: ${contacts}, tel. 01 89 47 00 14, ${CM2C_URL}`,
  de:`Gemäß den Bestimmungen des französischen Verbrauchergesetzbuchs zur Schlichtung von Verbraucherstreitigkeiten können Sie sich, nachdem Sie uns kontaktiert haben und unsere Antwort Sie nicht zufriedenstellt, kostenlos an folgende Verbraucherschlichtungsstelle wenden: ${contacts}, Tel. 01 89 47 00 14, ${CM2C_URL}`,
  pt:`Nos termos do Código do Consumo francês relativos à mediação de litígios de consumo, após nos contactar e caso a nossa resposta não seja satisfatória, pode recorrer gratuitamente a um procedimento de mediação de consumo junto de: ${contacts}, tel. 01 89 47 00 14, ${CM2C_URL}`,
  nl:`Volgens de bepalingen van het Franse consumentenwetboek over bemiddeling bij consumentengeschillen kunt u, nadat u contact met ons hebt opgenomen en als ons antwoord u niet tevredenstelt, gratis gebruikmaken van consumentenbemiddeling bij: ${contacts}, tel. 01 89 47 00 14, ${CM2C_URL}`,
  zh:`根据法国《消费者法典》关于消费者纠纷调解的规定，在您已联系我们且我们的答复未能令您满意的情况下，您可以免费向以下机构申请消费者纠纷调解：${contacts}，电话 01 89 47 00 14，${CM2C_URL}`,
  ja:`消費者紛争の調停に関するフランス消費法典の規定に基づき、当方にお問い合わせいただいた後も回答にご満足いただけない場合は、次の機関による消費者調停手続きを無料でご利用いただけます：${contacts}、電話 01 89 47 00 14、${CM2C_URL}`,
  ru:`В соответствии с положениями французского Потребительского кодекса о медиации потребительских споров, после обращения к нам и если наш ответ вас не удовлетворяет, вы можете бесплатно воспользоваться процедурой потребительской медиации в: ${contacts}, тел. 01 89 47 00 14, ${CM2C_URL}`,
  ar:`وفقًا لأحكام قانون الاستهلاك الفرنسي المتعلقة بوساطة منازعات المستهلكين، بعد التواصل معنا وإذا لم يكن ردنا مرضيًا لكم، يمكنكم اللجوء مجانًا إلى إجراءات وساطة المستهلك لدى: ${contacts}، هاتف 01 89 47 00 14، ${CM2C_URL}`,
  pl:`Zgodnie z przepisami francuskiego kodeksu konsumenckiego dotyczącymi mediacji w sporach konsumenckich, po skontaktowaniu się z nami i jeżeli nasza odpowiedź nie jest satysfakcjonująca, można bezpłatnie skorzystać z mediacji konsumenckiej prowadzonej przez: ${contacts}, tel. 01 89 47 00 14, ${CM2C_URL}`,
  tr:`Tüketici uyuşmazlıklarında arabuluculuğa ilişkin Fransız Tüketici Kanunu hükümleri uyarınca, bizimle iletişime geçtikten sonra yanıtımız sizi tatmin etmezse şu kuruluş aracılığıyla ücretsiz tüketici arabuluculuğuna başvurabilirsiniz: ${contacts}, tel. 01 89 47 00 14, ${CM2C_URL}`,
  ko:`소비자 분쟁 조정에 관한 프랑스 소비자법 규정에 따라, 먼저 당사에 문의하신 후에도 답변에 만족하지 못하신 경우 다음 기관의 소비자 분쟁 조정 절차를 무료로 이용하실 수 있습니다: ${contacts}, 전화 01 89 47 00 14, ${CM2C_URL}`,
  vi:`Theo quy định của Bộ luật Tiêu dùng Pháp về hòa giải tranh chấp tiêu dùng, sau khi liên hệ với chúng tôi và nếu câu trả lời chưa làm quý khách hài lòng, quý khách có thể sử dụng miễn phí thủ tục hòa giải tiêu dùng tại: ${contacts}, điện thoại 01 89 47 00 14, ${CM2C_URL}`,
  th:`ตามบทบัญญัติของประมวลกฎหมายผู้บริโภคฝรั่งเศสว่าด้วยการไกล่เกลี่ยข้อพิพาทผู้บริโภค หลังจากติดต่อเราแล้วและหากคำตอบยังไม่เป็นที่พอใจ ท่านสามารถใช้กระบวนการไกล่เกลี่ยข้อพิพาทผู้บริโภคโดยไม่เสียค่าใช้จ่ายได้ที่: ${contacts} โทร. 01 89 47 00 14, ${CM2C_URL}`,
  id:`Sesuai ketentuan Kitab Undang-Undang Konsumen Prancis tentang mediasi sengketa konsumen, setelah menghubungi kami dan apabila jawaban kami belum memuaskan, Anda dapat menggunakan prosedur mediasi konsumen secara gratis melalui: ${contacts}, tel. 01 89 47 00 14, ${CM2C_URL}`,
  uk:`Відповідно до положень французького Споживчого кодексу щодо медіації споживчих спорів, після звернення до нас і якщо наша відповідь вас не задовольняє, ви можете безкоштовно скористатися процедурою споживчої медіації в: ${contacts}, тел. 01 89 47 00 14, ${CM2C_URL}`,
  ro:`În conformitate cu dispozițiile Codului francez al consumului privind medierea litigiilor de consum, după ce ne-ați contactat și dacă răspunsul nostru nu vă mulțumește, puteți apela gratuit la o procedură de mediere a consumului prin: ${contacts}, tel. 01 89 47 00 14, ${CM2C_URL}`,
  el:`Σύμφωνα με τις διατάξεις του γαλλικού Κώδικα Καταναλωτή για τη διαμεσολάβηση καταναλωτικών διαφορών, αφού επικοινωνήσετε μαζί μας και εφόσον η απάντησή μας δεν σας ικανοποιεί, μπορείτε να προσφύγετε δωρεάν σε διαδικασία διαμεσολάβησης καταναλωτικών διαφορών στον φορέα: ${contacts}, τηλ. 01 89 47 00 14, ${CM2C_URL}`,
  cs:`V souladu s ustanoveními francouzského spotřebitelského zákoníku o mediaci spotřebitelských sporů můžete poté, co nás kontaktujete a pokud vás naše odpověď neuspokojí, bezplatně využít spotřebitelskou mediaci u: ${contacts}, tel. 01 89 47 00 14, ${CM2C_URL}`,
  sv:`Enligt bestämmelserna i den franska konsumentlagen om medling i konsumenttvister kan du, efter att ha kontaktat oss och om vårt svar inte är tillfredsställande, kostnadsfritt vända dig till följande organ för konsumentmedling: ${contacts}, tel. 01 89 47 00 14, ${CM2C_URL}`
});
export function mediationCopy(locale){
  if(!Object.hasOwn(MEDIATION_TEXT,locale))throw new RangeError("Unsupported mediation locale");
  // The official French text remains exact in textContent. Isolate LTR contact
  // details in Arabic without changing or translating the postal coordinates.
  let text=MEDIATION_TEXT[locale].replace(CM2C_URL,`<a href="${CM2C_URL}">${CM2C_URL}</a>`);
  if(locale==="ar")text=text.replace(contacts,`<bdi dir="ltr">${contacts}</bdi>`).replace("01 89 47 00 14",'<bdi dir="ltr">01 89 47 00 14</bdi>');
  return text;
}
// The account panel links to the dedicated legal notice (which carries the
// full mediation clause and mandatory notices) instead of repeating the whole
// clause next to a PRO offer that cannot be purchased.
export function mountPrecontractMediation({doc,getLocale,Observer=globalThis.MutationObserver}){
  const section=doc.getElementById("proSection");
  if(!section||doc.getElementById("warboostPrecontractMediation"))return ()=>{};
  const paragraph=doc.createElement("p");
  paragraph.id="warboostPrecontractMediation";paragraph.className="muted";
  const render=()=>{
    const locale=getLocale();
    mediationCopy(locale);// unsupported locales stay an explicit error
    const link=doc.createElement("a");
    link.href=PUBLIC_LEGAL_NOTICE_URL;link.textContent=publicOfferCopy(locale).legal;
    paragraph.replaceChildren(link);
    paragraph.lang=locale;paragraph.dir=locale==="ar"?"rtl":"ltr";
  };
  render();section.append(paragraph);
  const observer=Observer?new Observer(render):null;
  observer?.observe(doc.documentElement,{attributes:true,attributeFilter:["lang"]});
  return ()=>{observer?.disconnect();paragraph.remove();};
}
