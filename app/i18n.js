// Localize presentation only. Values used by encoders and saved settings remain stable.
(()=>{
 const names={fr:'Français',en:'English',es:'Español',de:'Deutsch',it:'Italiano',pt:'Português (Brasil)',zh:'简体中文',ja:'日本語',ko:'한국어',ar:'العربية',hi:'हिन्दी',ru:'Русский'}
 const rows=`Sélectionner une image|Select an image|Seleccionar una imagen|Bild auswählen|Seleziona un’immagine|Selecionar imagem|选择图片|画像を選択|이미지 선택|تحديد صورة|चित्र चुनें|Выбрать изображение
Changer d’image|Change image|Cambiar imagen|Bild wechseln|Cambia immagine|Trocar imagem|更换图片|画像を変更|이미지 변경|تغيير الصورة|चित्र बदलें|Сменить фото
Sélectionner une ou plusieurs images|Select one or more images|Seleccionar una o varias imágenes|Ein oder mehrere Bilder auswählen|Seleziona una o più immagini|Selecionar uma ou mais imagens|选择一张或多张图片|画像を1枚以上選択|하나 이상의 이미지 선택|اختر صورة أو أكثر|एक या अधिक चित्र चुनें|Выберите одно или несколько изображений
Choisit un modèle pour chaque image selon les visages et les détails.|Picks a model for each image based on faces and details.|Elige un modelo por imagen según los rostros y detalles.|Wählt für jedes Bild ein Modell anhand von Gesichtern und Details.|Sceglie un modello per ogni immagine in base a volti e dettagli.|Escolhe um modelo por imagem com base em rostos e detalhes.|根据面孔和细节为每张图片选择模型。|顔や細部をもとに画像ごとにモデルを選びます。|얼굴과 세부 정보에 따라 이미지마다 모델을 선택합니다.|يختار نموذجًا لكل صورة حسب الوجوه والتفاصيل.|चेहरों और बारीकियों के आधार पर हर चित्र के लिए मॉडल चुनता है।|Выбирает модель для каждого фото по лицам и деталям.
Applique le modèle deux fois|Runs the model twice|Aplica el modelo dos veces|Wendet das Modell zweimal an|Applica il modello due volte|Aplica o modelo duas vezes|运行模型两次|モデルを2回適用|모델을 두 번 적용|يطبّق النموذج مرتين|मॉडल दो बार चलाएँ|Применяет модель дважды
Réduis l’échelle ou désactive Double Upscale.|Reduce the scale or turn off Double Upscale.|Reduce la escala o desactiva Double Upscale.|Skalierung verringern oder Double Upscale deaktivieren.|Riduci la scala o disattiva Double Upscale.|Reduza a escala ou desative Double Upscale.|请降低倍率或关闭 Double Upscale。|倍率を下げるか、Double Upscale をオフにしてください。|배율을 줄이거나 Double Upscale을 끄세요.|قلّل المقياس أو عطّل Double Upscale.|स्केल कम करें या Double Upscale बंद करें।|Уменьшите масштаб или отключите Double Upscale.
Traitement des médias|Media processing|Procesamiento multimedia|Medienverarbeitung|Elaborazione multimediale|Processamento de mídia|媒体处理|メディア処理|미디어 처리|معالجة الوسائط|मीडिया प्रोसेसिंग|Обработка медиа
Codec de compression|Compression codec|Códec de compresión|Komprimierungscodec|Codec di compressione|Codec de compressão|压缩编码器|圧縮コーデック|압축 코덱|ترميز الضغط|कंप्रेशन कोडेक|Кодек сжатия
Auto accélère les aperçus et évite de réencoder les coupes compatibles. Classique utilise FFmpeg et FFprobe.|Auto optimizes previews and skips re-encoding for compatible cuts. Classic uses FFmpeg and FFprobe.|Auto optimiza las vistas previas y evita recodificar cortes compatibles. Clásico usa FFmpeg y FFprobe.|Auto optimiert Vorschauen und vermeidet Neukodierung bei passenden Schnitten. Klassisch nutzt FFmpeg und FFprobe.|Auto ottimizza le anteprime ed evita la ricodifica per i tagli compatibili. Classico usa FFmpeg e FFprobe.|Auto otimiza prévias e evita recodificar cortes compatíveis. Clássico usa FFmpeg e FFprobe.|自动模式优化预览，兼容的剪切无需重新编码。经典模式使用 FFmpeg 和 FFprobe。|自動ではプレビューを最適化し、対応するカットは再エンコードしません。クラシックでは FFmpeg と FFprobe を使用します。|자동은 미리보기를 최적화하고 가능한 경우 재인코딩 없이 자릅니다. 클래식은 FFmpeg와 FFprobe를 사용합니다.|الوضع التلقائي يحسّن المعاينات ويتجنب إعادة الترميز عند القص المتوافق. يستخدم الوضع الكلاسيكي FFmpeg وFFprobe.|ऑटो पूर्वावलोकन बेहतर बनाता है और संभव होने पर बिना री-एन्कोड किए काटता है। क्लासिक FFmpeg और FFprobe का उपयोग करता है।|Авто оптимизирует предпросмотр и по возможности обрезает без перекодирования. Классический режим использует FFmpeg и FFprobe.
H.264 est le plus compatible. HEVC et AV1 peuvent être plus lents sans accélération matérielle.|H.264 has the widest support. HEVC and AV1 can be slower without hardware acceleration.|H.264 ofrece mayor compatibilidad. HEVC y AV1 pueden ser más lentos sin aceleración por hardware.|H.264 ist am kompatibelsten. HEVC und AV1 können ohne Hardwarebeschleunigung langsamer sein.|H.264 è il più compatibile. HEVC e AV1 possono essere più lenti senza accelerazione hardware.|H.264 é o mais compatível. HEVC e AV1 podem ser mais lentos sem aceleração de hardware.|H.264 兼容性最好。没有硬件加速时，HEVC 和 AV1 可能较慢。|H.264 は互換性が高く、HEVC と AV1 はハードウェア支援なしでは遅くなる場合があります。|H.264는 호환성이 높습니다. HEVC 및 AV1은 하드웨어 가속 없이 느릴 수 있습니다.|H.264 هو الأكثر توافقًا. قد يكون HEVC وAV1 أبطأ بدون تسريع الأجهزة.|H.264 सबसे अधिक संगत है। हार्डवेयर एक्सेलेरेशन के बिना HEVC और AV1 धीमे हो सकते हैं।|H.264 наиболее совместим. Без аппаратного ускорения HEVC и AV1 могут работать медленнее.
Recommandé|Recommended|Recomendado|Empfohlen|Consigliato|Recomendado|推荐|おすすめ|추천|موصى به|अनुशंसित|Рекомендуется
Échelle|Scale|Escala|Skalierung|Scala|Escala|缩放倍数|倍率|배율|المقياس|स्केल|Масштаб
Modèle Upscale|Upscale model|Modelo Upscale|Upscale-Modell|Modello Upscale|Modelo Upscale|Upscale 模型|Upscale モデル|Upscale 모델|نموذج Upscale|Upscale मॉडल|Модель Upscale
Envoyer vers Upscale|Send to Upscale|Enviar a Upscale|An Upscale senden|Invia a Upscale|Enviar para Upscale|发送到 Upscale|Upscale に送る|Upscale로 보내기|إرسال إلى Upscale|Upscale पर भेजें|Отправить в Upscale
Dépose une ou plusieurs images ici|Drop one or more images here|Suelta una o varias imágenes aquí|Ein oder mehrere Bilder hier ablegen|Trascina qui una o più immagini|Solte uma ou mais imagens aqui|拖放一张或多张图片到这里|ここに画像を1枚以上ドロップ|여기에 하나 이상의 이미지 놓기|أفلت صورة أو أكثر هنا|एक या अधिक चित्र यहाँ छोड़ें|Перетащите сюда одно или несколько изображений
Comparer|Compare|Comparar|Vergleichen|Confronta|Comparar|比较|比較|비교|مقارنة|तुलना करें|Сравнить
Avant|Before|Antes|Vorher|Prima|Antes|之前|処理前|이전|قبل|पहले|До
Après|After|Después|Nachher|Dopo|Depois|之后|処理後|이후|بعد|बाद में|После
Voir le résultat|Show result|Ver resultado|Ergebnis zeigen|Mostra risultato|Ver resultado|查看结果|結果を表示|결과 보기|عرض النتيجة|परिणाम देखें|Показать результат
Transitions entre les onglets|Tab transitions|Transiciones entre pestañas|Tab-Übergänge|Transizioni tra schede|Transições entre abas|标签页切换动画|タブ切り替えアニメーション|탭 전환 효과|انتقالات علامات التبويب|टैब ट्रांज़िशन|Переходы между вкладками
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
