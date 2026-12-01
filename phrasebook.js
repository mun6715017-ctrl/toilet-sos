const Phrasebook = (() => {
  const codes = ['ko', 'en', 'ja', 'zh-Hans', 'zh-Hant', 'es', 'vi', 'th', 'fil', 'id'];
  // ID, icon, matching facility condition, then localized label and sentence pairs.
  const rows = [
    ['location','📍',null,'화장실 위치','화장실이 어디에 있나요?','Location','Where is the restroom?','場所','トイレはどこですか？','位置','请问洗手间在哪里？','位置','請問洗手間在哪裡？',"Ubicación","¿Dónde está el baño?","Vị trí","Nhà vệ sinh ở đâu ạ?","ตำแหน่งห้องน้ำ","ห้องน้ำอยู่ที่ไหนคะ/ครับ?","Lokasyon","Nasaan po ang banyo?","Lokasi","Di mana toiletnya?"],
    ['urgent','🚨',null,'긴급 상황','급한데 가장 가까운 화장실이 어디인가요?','Urgent','It’s urgent. Where is the nearest restroom?','急いでいます','急いでいるのですが、一番近いトイレはどこですか？','紧急情况','我很急，请问最近的洗手间在哪里？','緊急情況','我很急，請問最近的洗手間在哪裡？',"Urgencia","Es urgente. ¿Dónde está el baño más cercano?","Khẩn cấp","Tôi đang rất cần đi vệ sinh. Nhà vệ sinh gần nhất ở đâu ạ?","กรณีเร่งด่วน","ขอเข้าห้องน้ำด่วน ห้องน้ำที่ใกล้ที่สุดอยู่ที่ไหนคะ/ครับ?","Apurahan","Kailangan ko na pong magbanyo. Nasaan po ang pinakamalapit?","Mendesak","Saya sedang terburu-buru. Di mana toilet terdekat?"],
    ['permission','🚪','staffRequired','이용 허가','화장실을 사용해도 될까요?','Permission','May I use the restroom?','利用の許可','トイレをお借りしてもいいですか？','使用许可','我可以使用洗手间吗？','使用許可','我可以借用洗手間嗎？',"Permiso","¿Puedo usar el baño?","Xin phép","Tôi có thể dùng nhà vệ sinh được không ạ?","ขออนุญาต","ขอใช้ห้องน้ำได้ไหมคะ/ครับ?","Pahintulot","Maaari ko po bang gamitin ang banyo?","Izin","Bolehkah saya menggunakan toilet?"],
    ['password','🔑','passwordRequired','비밀번호','화장실 비밀번호를 알려주시겠어요?','Door code','Could you tell me the restroom door code?','暗証番号','トイレの暗証番号を教えていただけますか？','门锁密码','可以告诉我洗手间的密码吗？','門鎖密碼','可以告訴我洗手間的密碼嗎？',"Código de la puerta","¿Podría decirme el código de la puerta del baño?","Mã cửa","Bạn có thể cho tôi biết mã cửa nhà vệ sinh được không ạ?","รหัสประตู","ขอทราบรหัสประตูห้องน้ำได้ไหมคะ/ครับ?","Code ng pinto","Maaari po bang malaman ang code ng pinto ng banyo?","Kode pintu","Boleh beri tahu saya kode pintu toiletnya?"],
    ['fee','💳','paid','유료 이용','화장실을 이용하려면 돈을 내야 하나요?','Fee','Do I have to pay to use the restroom?','利用料金','トイレの利用には料金がかかりますか？','使用费用','使用洗手间需要付费吗？','使用費用','使用洗手間需要付費嗎？',"Coste","¿Hay que pagar para usar el baño?","Phí sử dụng","Dùng nhà vệ sinh có mất phí không ạ?","ค่าบริการ","ต้องเสียเงินเพื่อใช้ห้องน้ำไหมคะ/ครับ?","Bayad","May bayad po ba ang paggamit ng banyo?","Biaya","Apakah saya harus membayar untuk menggunakan toilet?"],
    ['purchase','🛍️','purchaseRequired','상품 구매 조건','물건을 구매해야 화장실을 이용할 수 있나요?','Purchase requirement','Do I need to buy something to use the restroom?','購入条件','トイレを使うには何か買う必要がありますか？','消费要求','需要购买商品才能使用洗手间吗？','消費要求','需要購買商品才能使用洗手間嗎？',"Compra requerida","¿Tengo que comprar algo para usar el baño?","Yêu cầu mua hàng","Tôi có cần mua gì để dùng nhà vệ sinh không ạ?","เงื่อนไขการซื้อ","ต้องซื้อสินค้าก่อนจึงจะใช้ห้องน้ำได้หรือเปล่าคะ/ครับ?","Kailangang bumili","Kailangan ko po bang bumili para makagamit ng banyo?","Syarat pembelian","Apakah saya harus membeli sesuatu untuk menggunakan toilet?"],
    ['floor','🏢','floorUnknown','층수 확인','화장실은 몇 층에 있나요?','Floor','What floor is the restroom on?','階数','トイレは何階にありますか？','楼层','请问洗手间在几楼？','樓層','請問洗手間在幾樓？',"Planta","¿En qué planta está el baño?","Tầng","Nhà vệ sinh ở tầng mấy ạ?","ชั้น","ห้องน้ำอยู่ชั้นไหนคะ/ครับ?","Palapag","Saang palapag po ang banyo?","Lantai","Toiletnya ada di lantai berapa?"],
    ['accessible','♿','accessible','장애인 화장실','휠체어로 이용할 수 있는 화장실이 있나요?','Wheelchair access','Is there a wheelchair-accessible restroom?','車いす対応','車いすで利用できるトイレはありますか？','无障碍洗手间','有轮椅可以使用的洗手间吗？','無障礙洗手間','有輪椅可以使用的洗手間嗎？',"Acceso en silla de ruedas","¿Hay un baño accesible en silla de ruedas?","Sử dụng xe lăn","Có nhà vệ sinh dành cho người dùng xe lăn không ạ?","ห้องน้ำสำหรับรถเข็น","มีห้องน้ำที่ใช้รถเข็นได้ไหมคะ/ครับ?","Access para sa wheelchair","May banyo po bang puwedeng gamitin ng naka-wheelchair?","Akses kursi roda","Apakah ada toilet yang dapat diakses dengan kursi roda?"],
    ['changing','👶','babyChanging','영유아 케어','아기 기저귀를 갈 수 있는 곳이 있나요?','Baby changing','Is there somewhere I can change my baby’s diaper?','おむつ替え','赤ちゃんのおむつを替えられる場所はありますか？','更换尿布','有可以给宝宝换尿布的地方吗？','更換尿布','有可以幫寶寶換尿布的地方嗎？',"Cambio de pañal","¿Hay algún sitio donde pueda cambiarle el pañal a mi bebé?","Thay tã cho bé","Có chỗ nào để tôi thay tã cho bé không ạ?","เปลี่ยนผ้าอ้อม","มีที่ให้เปลี่ยนผ้าอ้อมเด็กไหมคะ/ครับ?","Pagpapalit ng lampin","May lugar po ba kung saan puwedeng palitan ang lampin ng sanggol ko?","Ganti popok","Apakah ada tempat untuk mengganti popok bayi saya?"],
    ['family','👪','familyRestroom','가족 화장실','아이와 함께 이용할 수 있는 가족 화장실이 있나요?','Family restroom','Is there a family restroom I can use with my child?','ファミリートイレ','子どもと一緒に使えるファミリートイレはありますか？','家庭洗手间','有可以和孩子一起使用的家庭洗手间吗？','親子洗手間','有可以和孩子一起使用的親子洗手間嗎？',"Baño familiar","¿Hay un baño familiar que pueda usar con mi hijo?","Nhà vệ sinh gia đình","Có nhà vệ sinh gia đình để tôi dùng cùng con không ạ?","ห้องน้ำสำหรับครอบครัว","มีห้องน้ำสำหรับครอบครัวที่เข้าใช้กับลูกได้ไหมคะ/ครับ?","Banyo para sa pamilya","May banyong pampamilya po ba na magagamit ko kasama ang anak ko?","Toilet keluarga","Apakah ada toilet keluarga yang bisa saya gunakan bersama anak?"],
  ];
  const copy = {
    ko:['화장실 찾기 회화','이 문장을 직원에게 보여주세요.','큰 글씨로 보기','한국어 듣기','복사','닫기','복사했습니다.','문장을 길게 눌러 직접 복사하세요.','이 기기에서 한국어 음성을 재생할 수 없어요. 오프라인에서는 기기에 설치된 음성이 필요해요.','이 시설에 맞는 회화','전체 회화 보기'],
    en:['Toilet Phrasebook','Show this sentence to a staff member.','Enlarge','Play Korean','Copy','Close','Copied.','Select the sentence to copy it manually.','Korean audio is unavailable. Offline playback requires an installed Korean voice.','Phrases for this restroom','View all phrases'],
    ja:['トイレ会話集','この文をスタッフに見せてください。','拡大表示','韓国語を再生','コピー','閉じる','コピーしました。','文を選択してコピーしてください。','韓国語の音声を再生できません。オフラインでは端末に韓国語の音声が必要です。','この施設で使えるフレーズ','すべてのフレーズを見る'],
    'zh-Hans':['洗手间实用会话','请把这句话出示给工作人员。','放大显示','播放韩语','复制','关闭','已复制。','请选择句子并手动复制。','无法播放韩语语音。离线播放需要设备安装韩语语音。','适用于此设施的会话','查看全部会话'],
    'zh-Hant':['洗手間實用會話','請把這句話出示給工作人員。','放大顯示','播放韓語','複製','關閉','已複製。','請選取句子並手動複製。','無法播放韓語語音。離線播放需要裝置安裝韓語語音。','適用於此設施的會話','查看全部會話'],
   es:["Guía de frases para encontrar un baño","Muestra esta frase al personal.","Ampliar","Reproducir en coreano","Copiar","Cerrar","Se ha copiado.","Selecciona la frase para copiarla manualmente.","El audio en coreano no está disponible. Para usarlo sin conexión, instala una voz coreana en el dispositivo.","Frases para este baño","Ver todas las frases"],
   vi:["Cẩm nang câu hỏi tìm nhà vệ sinh","Hãy đưa câu này cho nhân viên xem.","Phóng to","Nghe tiếng Hàn","Sao chép","Đóng","Đã sao chép.","Chọn câu để sao chép thủ công.","Không phát được tiếng Hàn. Để nghe ngoại tuyến, thiết bị cần cài giọng tiếng Hàn.","Câu phù hợp với địa điểm này","Xem tất cả các câu"],
   th:["คู่มือประโยคถามหาห้องน้ำ","แสดงประโยคนี้ให้พนักงานดู","ขยายข้อความ","ฟังภาษาเกาหลี","คัดลอก","ปิด","คัดลอกแล้ว","เลือกข้อความเพื่อคัดลอกด้วยตนเอง","ไม่สามารถเล่นเสียงภาษาเกาหลีได้ การฟังแบบออฟไลน์ต้องติดตั้งเสียงภาษาเกาหลีบนอุปกรณ์","ประโยคสำหรับห้องน้ำนี้","ดูทุกประโยค"],
   fil:["Mga Parirala sa Paghahanap ng Banyo","Ipakita ang pangungusap na ito sa kawani.","Palakihin","Pakinggan sa Korean","Kopyahin","Isara","Nakopya na.","Piliin ang pangungusap para makopya ito nang mano-mano.","Hindi available ang Korean na audio. Kailangan ng naka-install na Korean na boses para mapakinggan ito offline.","Mga parirala para sa banyong ito","Tingnan lahat ng parirala"],
   id:["Panduan Percakapan Mencari Toilet","Tunjukkan kalimat ini kepada petugas.","Perbesar","Putar dalam bahasa Korea","Salin","Tutup","Tersalin.","Pilih kalimat untuk menyalinnya secara manual.","Audio bahasa Korea tidak tersedia. Untuk memutar secara luring, pasang suara bahasa Korea di perangkat.","Frasa untuk toilet ini","Lihat semua frasa"],
  };
  const phrases = rows.map(([id, icon, condition, ...text], priority) => ({
    id, icon, condition, priority, korean:text[1],
    translations:Object.fromEntries(codes.map((code, i) => [code,{label:text[i*2], sentence:text[i*2+1]}])),
  }));
  const find = id => phrases.find(phrase => phrase.id === id);
  function recommendations(place) {
    const flags = {
      ...place,
      floorUnknown: place.floor == null && !/(?:B\d|\d\s*층)/i.test(place.name+' '+(place.detail||'').split(/[.。]/)[0]),
      passwordRequired: place.passwordRequired === true || /비밀번호/.test(place.accessNote||''),
      staffRequired: place.staffRequired === true || /직원.*문의|직원.*허가/.test(place.accessNote||''),
      purchaseRequired: place.purchaseRequired === true || /구매.*필요|구매 후/.test(place.accessNote||''),
      paid: place.paid === true || /유료/.test(place.accessNote||''),
    };
    return phrases.filter(phrase => phrase.condition && flags[phrase.condition] === true);
  }
  function stop() { window.speechSynthesis?.cancel(); }
  function play(sentence, onError) {
    stop();
    const speaker = window.speechSynthesis;
    const voice = speaker?.getVoices().filter(v => /^ko(?:[-_]|$)/i.test(v.lang))
      .find(v => v.localService || navigator.onLine);
    if (!voice || typeof SpeechSynthesisUtterance !== 'function') return onError();
    const utterance = new SpeechSynthesisUtterance(sentence);
    utterance.voice=voice;
    utterance.lang='ko-KR';
    utterance.rate=0.9;
    utterance.onerror=event=>{if(!['canceled','interrupted'].includes(event.error))onError();};
    speaker.speak(utterance);
  }
  return {codes, phrases, copy, find, recommendations, stop, play};
})();
