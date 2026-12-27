// Localize presentation only. Values used by encoders and saved settings remain stable.
(()=>{
 const names={fr:'Français',en:'English',es:'Español',de:'Deutsch',it:'Italiano',pt:'Português (Brasil)',zh:'简体中文',ja:'日本語',ko:'한국어',ar:'العربية',hi:'हिन्दी',ru:'Русский'}
 const rows=`Transitions entre les onglets|Tab transitions|Transiciones entre pestañas|Tab-Übergänge|Transizioni tra schede|Transições entre abas|标签页切换动画|タブ切り替えアニメーション|탭 전환 효과|انتقالات علامات التبويب|टैब ट्रांज़िशन|Переходы между вкладками
Animations du robot et de l’interface|Robot and interface animations|Animaciones del robot y de la interfaz|Roboter- und Oberflächenanimationen|Animazioni del robot e dell’interfaccia|Animações do robô e da interface|机器人和界面动画|ロボットと画面のアニメーション|로봇 및 인터페이스 애니메이션|حركات الروبوت والواجهة|रोबोट और इंटरफ़ेस के ऐनिमेशन|Анимации робота и интерфейса
Modifier|Edit|Editar|Bearbeiten|Modifica|Editar|编辑|編集|편집|تعديل|संपादित करें|Изменить
Texte complet|Full text|Texto completo|Volltext|Testo completo|Texto completo|全文|全文|전체 텍스트|النص الكامل|पूरा पाठ|Весь текст
Horodatage|Timestamps|Marcas de tiempo|Zeitmarken|Tempi|Marcações de tempo|时间戳|タイムスタンプ|타임스탬프|الطوابع الزمنية|समय चिह्न|По времени
Lire|Play|Reproducir|Abspielen|Riproduci|Reproduzir|播放|再生|재생|تشغيل|चलाएँ|Воспроизвести
Réutiliser|Reuse|Reutilizar|Wiederverwenden|Riutilizza|Reutilizar|重复使用|再利用|재사용|إعادة الاستخدام|फिर उपयोग करें|Использовать снова
Méthode|Method|Método|Methode|Metodo|Método|方式|方式|방식|الطريقة|तरीका|Метод
Stéréo|Stereo|Estéreo|Stereo|Stereo|Estéreo|立体声|ステレオ|스테레오|ستيريو|स्टीरियो|Стерео
Spleeter · IA|Spleeter · AI|Spleeter · IA|Spleeter · KI|Spleeter · IA|Spleeter · IA|Spleeter · AI|Spleeter · AI|Spleeter · AI|Spleeter · AI|Spleeter · AI|Spleeter · ИИ
Aperçu|Preview|Vista previa|Vorschau|Anteprima|Prévia|预览|プレビュー|미리보기|معاينة|पूर्वावलोकन|Просмотр
Envoyer vers…|Send to…|Enviar a…|Senden an…|Invia a…|Enviar para…|发送到…|送る…|보내기…|إرسال إلى…|भेजें…|Отправить в…
Tout exporter|Export all|Exportar todo|Alle exportieren|Esporta tutto|Exportar tudo|全部导出|すべて書き出す|모두 내보내기|تصدير الكل|सभी निर्यात करें|Экспортировать всё
Aucun média|No media yet|Sin archivos|Keine Medien|Nessun file|Sem arquivos|暂无媒体|メディアなし|미디어 없음|لا توجد وسائط|कोई मीडिया नहीं|Нет файлов
Libérer le cache inutilisé|Clear unused cache|Borrar caché sin usar|Ungenutzten Cache leeren|Libera cache inutilizzata|Limpar cache não usado|清除未使用的缓存|未使用のキャッシュを削除|미사용 캐시 삭제|حذف الملفات المؤقتة غير المستخدمة|अप्रयुक्त कैश हटाएँ|Очистить неиспользуемый кеш
Séparer la voix et les instruments sur ce PC|Separate vocals and instruments on this PC|Separar voz e instrumentos en este PC|Gesang und Instrumente lokal trennen|Separa voce e strumenti sul PC|Separe voz e instrumentos neste PC|在本机分离人声与伴奏|このPCでボーカルと伴奏を分離|이 PC에서 보컬과 반주 분리|فصل الصوت عن الموسيقى محليًا|इस पीसी पर आवाज़ और संगीत अलग करें|Разделение вокала и музыки на ПК
Un seul média à la fois|One file at a time|Un archivo a la vez|Nur eine Datei|Un file alla volta|Um arquivo por vez|每次一个文件|一度に1ファイル|한 번에 파일 하나|ملف واحد في كل مرة|एक बार में एक फ़ाइल|По одному файлу
Utilise Clear pour remplacer le média.|Use Clear to replace the media.|Usa Clear para cambiar el archivo.|Zum Ersetzen Clear drücken.|Usa Clear per sostituire il file.|Use Clear para substituir o arquivo.|按 Clear 更换媒体。|Clear でメディアを入れ替えます。|Clear를 눌러 교체하세요.|اضغط Clear لاستبدال الوسائط.|बदलने के लिए Clear दबाएँ।|Для замены нажмите Clear.
Copier|Copy|Copiar|Kopieren|Copia|Copiar|复制|コピー|복사|نسخ|कॉपी करें|Копировать
Texte trop long|Text too long|Texto demasiado largo|Text zu lang|Testo troppo lungo|Texto muito longo|文字过长|テキストが長すぎます|텍스트가 너무 깁니다|النص طويل جدًا|पाठ बहुत लंबा है|Слишком длинный текст`
 for(const row of rows.split('\n')){
  const [fr,...values]=row.split('|')
  Object.keys(names).slice(1).forEach((lang,i)=>catalog[lang][fr]=values[i])
 }
 const known=k=>Object.hasOwn(names,k)
 const initial=read('locale','')
 const system=navigator.language.split('-')[0]
 let locale=known(initial)?initial:known(system)?system:'en'
 const original=new WeakMap()
 const tr=t=>locale==='fr'||!Object.hasOwn(catalog.en,t)?t:(catalog[locale][t]||catalog.en[t])
 function translate(raw){
  const key=raw.trim()
  if(!key||locale==='fr'||key.includes('\\'))return raw
  const part=t=>{
   if(Object.hasOwn(catalog.en,t))return tr(t)
   if(/^(?:Vidéo|Audio|Sans son) · /.test(t))return t.replace(/^[^·]+(?= ·)/,tr)
   if(t.includes(' · '))return t.split(' · ').map(part).join(' · ')
   if(/^\d+ sur \d+ en cours$/.test(t))return t.replace('sur',tr('sur')).replace('en cours',tr('en cours'))
   if(/^\d+ /.test(t))return t.replace(/^(\d+) (.+)$/,(_,n,k)=>n+' '+tr(k))
   return t.replace(/^(Retiré|Muet|Choisis le dossier du fichier|Utilise l’extension \.|Nom du fichier|Fichier)(?= |\d)/,tr).replace(/sans extension$/,tr)
  }
  return raw.replace(key,()=>part(key))
 }
 const attrs=['title','placeholder','aria-label','label']
 function apply(node,key,raw,set){
  if(!raw)return
  let records=original.get(node)
  if(!records)original.set(node,records={})
  const source=records[key]?.rendered===raw?records[key].source:raw
  const rendered=translate(source)
  records[key]={source,rendered}
  if(raw!==rendered)set(rendered)
 }
 function render(node){
  if(node.nodeType===3){
   const el=node.parentElement
   if(!el||!node.data.trim()||el.closest('script,style,[data-literal],.inspect b,.historyBody b,#list .path,textarea'))return
   if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=el.text
   apply(node,'text',node.data,v=>node.data=v)
  }else if(node.nodeType===1&&!node.matches('script,style,[data-literal]')){
   for(const attr of attrs)if(node.hasAttribute(attr))apply(node,attr,node.getAttribute(attr),v=>node.setAttribute(attr,v))
   if(!node.matches('svg:not(.bot),.robot,.appIcon'))for(const child of node.childNodes)render(child)
  }
 }
 window.originalLabel=node=>original.get(node)?.text?.source??node.textContent
 window.translate=translate
 const observer=new MutationObserver(list=>{
  for(const m of list){
   if(m.type==='childList'){for(const n of m.addedNodes)render(n)}
   else if(m.type==='attributes'){
    const el=m.target,k=m.attributeName
    apply(el,k,el.getAttribute(k),v=>el.setAttribute(k,v))
   }else render(m.target)
  }
 })
 observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attrs})
 function change(k,persist=true){
  if(!known(k))return
  locale=k
  document.documentElement.lang=k
  document.documentElement.dir=k==='ar'?'rtl':'ltr'
  if(persist)save('locale',k)
  document.querySelectorAll('[data-locale]').forEach(el=>el.value=k)
  render(document.body)
  window.dispatchEvent(new Event('localechanged'))
 }
 for(const key of ['alert','confirm','prompt']){
  const fn=window[key]
  window[key]=(message,...args)=>fn.call(window,translate(message),...args)
 }
 window.localeUI={names,initial,system,known,change,get current(){return locale}}
 change(locale,false)
})()
