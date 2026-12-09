// Ephemeral navigation only. Never serializes inputs, photos or profile data.
const COPY={
  fr:"Retour à l’accueil différé pour préserver ta saisie ou tes captures. Termine ou annule volontairement la saisie en cours.",
  "en-GB":"Return to Home is deferred to preserve your edits or photos. Finish or explicitly cancel your current edit.",
  "en-US":"Return to Home is deferred to preserve your edits or photos. Finish or explicitly cancel your current edit.",
  es:"La vuelta al inicio se aplaza para conservar tus cambios o fotos. Termina o cancela expresamente la edición actual.",
  it:"Il ritorno alla home è rinviato per conservare modifiche o foto. Completa o annulla esplicitamente la modifica in corso.",
  de:"Die Rückkehr zur Startseite wurde verschoben, um Eingaben oder Fotos zu erhalten. Schließe die Bearbeitung ab oder brich sie ausdrücklich ab.",
  pt:"O regresso ao início foi adiado para preservar alterações ou fotos. Conclui ou cancela explicitamente a edição atual.",
  nl:"Terugkeer naar Home is uitgesteld om je wijzigingen of foto's te bewaren. Rond je bewerking af of annuleer deze bewust.",
  zh:"为保留你的编辑内容或照片，已暂缓返回首页。请完成或明确取消当前编辑。",
  ja:"入力内容や写真を保持するため、ホームへの移動を保留しています。現在の編集を完了するか、明示的にキャンセルしてください。",
  ru:"Возврат на главную отложен, чтобы сохранить изменения или фотографии. Завершите или явно отмените редактирование.",
  ar:"تم تأجيل العودة إلى الصفحة الرئيسية للحفاظ على تعديلاتك أو صورك. أكمل التعديل الحالي أو ألغِه صراحةً.",
  pl:"Powrót do strony głównej odroczono, aby zachować zmiany lub zdjęcia. Zakończ edycję albo świadomie ją anuluj.",
  tr:"Düzenlemelerini veya fotoğraflarını korumak için ana sayfaya dönüş ertelendi. Düzenlemeyi tamamla veya açıkça iptal et.",
  ko:"입력 내용이나 사진을 보존하기 위해 홈 이동을 보류했습니다. 현재 편집을 완료하거나 명시적으로 취소하세요.",
  vi:"Đã hoãn về trang chủ để giữ nội dung chỉnh sửa hoặc ảnh. Hãy hoàn tất hoặc chủ động hủy chỉnh sửa hiện tại.",
  th:"เลื่อนการกลับหน้าหลักเพื่อรักษาข้อมูลที่แก้ไขหรือรูปภาพ กรุณาแก้ไขให้เสร็จหรือยกเลิกการแก้ไขปัจจุบันอย่างชัดเจน",
  id:"Kembali ke beranda ditunda untuk menjaga perubahan atau foto. Selesaikan atau batalkan pengeditan saat ini secara tegas.",
  uk:"Повернення на головну відкладено, щоб зберегти зміни або фотографії. Завершіть або явно скасуйте редагування.",
  ro:"Revenirea la pagina principală este amânată pentru a păstra modificările sau fotografiile. Finalizează sau anulează explicit editarea.",
  el:"Η επιστροφή στην αρχική αναβλήθηκε για να διατηρηθούν αλλαγές ή φωτογραφίες. Ολοκλήρωσε ή ακύρωσε ρητά την επεξεργασία.",
  cs:"Návrat na úvod byl odložen kvůli zachování úprav nebo fotografií. Dokonči úpravy nebo je výslovně zruš.",
  sv:"Återgång till startsidan skjuts upp för att bevara ändringar eller foton. Slutför eller avbryt redigeringen uttryckligen."
};
export function idleDraftCopy(locale){return COPY[locale]||COPY[String(locale).split("-")[0]]||COPY["en-GB"]}

export function createIdleHomeController({documentRef=globalThis.document,windowRef=globalThis.window,
  closeDrawers=()=>{},clearReturnView=()=>{},hasCapture=()=>false,getLocale=()=>"fr"}={}){
  const drafts=new Map(),baselines=new WeakMap();
  const value=node=>node.type==="checkbox"||node.type==="radio"?node.checked:node.value;
  function editable(node){return node?.matches?.(".drawer input, .drawer textarea, .drawer select, dialog input, dialog textarea, dialog select")
    &&!["button","submit","hidden"].includes(node.type)&&node.id!=="languageSelect"}
  documentRef?.addEventListener?.("focusin",event=>{
    if(editable(event.target)&&!drafts.has(event.target))baselines.set(event.target,value(event.target));
  },true);
  const track=event=>{
    const node=event.target;
    if(event.isTrusted===false||!editable(node))return;
    if(!baselines.has(node))baselines.set(node,node.type==="checkbox"||node.type==="radio"?node.defaultChecked:node.defaultValue??"");
    if(node.type==="file"?node.files?.length:value(node)!==baselines.get(node))drafts.set(node,true);
    else drafts.delete(node);
  };
  documentRef?.addEventListener?.("input",track,true);
  documentRef?.addEventListener?.("change",track,true);
  function hasDraft(){
    for(const node of drafts.keys()){
      if(!node.isConnected||value(node)===baselines.get(node))drafts.delete(node);
    }
    return drafts.size>0||hasCapture();
  }
  function showDeferred(){
    let notice=documentRef?.getElementById?.("idleDraftNotice");
    if(!notice){
      notice=documentRef.createElement("div");notice.id="idleDraftNotice";
      notice.className="notice warn";notice.setAttribute("role","status");
      notice.style.cssText="position:fixed;bottom:12px;left:12px;right:12px;z-index:10050;padding:16px";
      documentRef.body.append(notice);
    }
    notice.textContent=idleDraftCopy(getLocale());
    notice.dir=String(getLocale()).startsWith("ar")?"rtl":"auto";
  }
  function home(){
    closeDrawers();clearReturnView();
    for(const dialog of documentRef?.querySelectorAll?.("dialog[open]")||[])dialog.close();
    for(const node of documentRef?.querySelectorAll?.(".drawer")||[])node.scrollTop=0;
    documentRef?.getElementById?.("idleDraftNotice")?.remove();
    try{windowRef?.scrollTo?.(0,0)}catch{}
  }
  return {hasDraft,showDeferred,home,
    // A user's own close/cancel action is not an automatic discard.
    acknowledgeClosed:()=>{for(const node of drafts.keys())if(!node.closest?.(".drawer.open, dialog[open]"))drafts.delete(node)}
  };
}
