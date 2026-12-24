// Privacy sections added for the public guest launch: operator status, legal basis, retention, complaints.
import type { Locale } from "./config";

const EU = "https://www.edpb.europa.eu/about-edpb/about-edpb/members_en";
const UK = "https://ico.org.uk/make-a-complaint/";

export const PRIVACY_EXTRA: Record<Locale, string[][]> = {
  en: [
    ["Responsible operator", "A responsible adult operator, with a country and a legal address for data matters, has not been appointed yet. This notice will name them when that is done."],
    ["Legal basis", "Where your law asks for one: showing what you request and keeping the site secure rest on legitimate interest; your position and remembering your language rest on your consent, which you can withdraw in the browser or the menu."],
    ["Keeping and deleting", "- On your device: until you press erase or clear the browser.", "- Request logs: kept by the hosting and data providers for the periods in their own policies.", "- Earlier accounts: kept until deletion is requested."],
    ["Complaints", "You may complain to the data protection authority where you live.", "- European Union: " + EU, "- United Kingdom: " + UK],
  ],
  ru: [
    ["Ответственный оператор", "Ответственный взрослый оператор со страной и юридическим адресом по вопросам данных пока не назначен. Когда это будет сделано, он будет назван здесь."],
    ["Правовое основание", "Там, где закон его требует: показ того, что вы просите, и защита сайта основаны на законном интересе; ваше местоположение и запоминание языка — на вашем согласии, которое можно отозвать в браузере или в меню."],
    ["Хранение и удаление", "- На устройстве: пока вы не нажмёте «стереть» или не очистите браузер.", "- Журналы запросов: у хостинга и поставщиков данных в сроки из их правил.", "- Старые аккаунты: до просьбы об удалении."],
    ["Жалобы", "Вы можете пожаловаться в орган по защите данных по месту жительства.", "- Европейский союз: " + EU, "- Великобритания: " + UK],
  ],
  uz: [
    ["Mas’ul operator", "Ma’lumotlar bo‘yicha davlati va yuridik manzili ko‘rsatilgan voyaga yetgan mas’ul operator hali tayinlanmagan. Tayinlangach, shu yerda ko‘rsatiladi."],
    ["Huquqiy asos", "Qonun talab qilgan joyda: so‘ragan narsangizni ko‘rsatish va saytni himoya qilish qonuniy manfaatga, joylashuvingiz va tilni eslab qolish esa roziligingizga asoslanadi; uni brauzer yoki menyuda qaytarib olishingiz mumkin."],
    ["Saqlash va o‘chirish", "- Qurilmangizda: siz o‘chirmaguningizcha yoki brauzerni tozalamaguningizcha.", "- So‘rov jurnallari: xosting va ma’lumot yetkazuvchilarda, ularning qoidalaridagi muddatda.", "- Eski akkauntlar: o‘chirish so‘ralguncha."],
    ["Shikoyatlar", "Yashash joyingizdagi ma’lumotlarni himoya qilish organiga shikoyat qilishingiz mumkin.", "- Yevropa Ittifoqi: " + EU, "- Buyuk Britaniya: " + UK],
  ],
  zh: [
    ["责任运营者", "目前尚未指定对数据事务负责的成年运营者（含所在国家和法律地址）。指定后将在此公布。"],
    ["法律依据", "在法律要求时：展示您请求的内容和保护网站安全基于正当利益；您的位置和记住语言基于您的同意，您可以在浏览器或菜单中撤回。"],
    ["保存与删除", "- 设备上的数据：直到您点击清除或清理浏览器。", "- 请求日志：由托管商和数据提供方按其政策规定的期限保存。", "- 旧账户：保存至收到删除请求。"],
    ["投诉", "您可以向居住地的数据保护机构投诉。", "- 欧盟：" + EU, "- 英国：" + UK],
  ],
  es: [
    ["Operador responsable", "Todavía no se ha designado un operador adulto responsable, con país y dirección legal para asuntos de datos. Se indicará aquí cuando exista."],
    ["Base jurídica", "Cuando tu ley la exija: mostrar lo que pides y proteger el sitio se basan en el interés legítimo; tu posición y recordar el idioma, en tu consentimiento, que puedes retirar en el navegador o en el menú."],
    ["Conservación y borrado", "- En tu dispositivo: hasta que pulses borrar o limpies el navegador.", "- Registros de solicitudes: los guardan el alojamiento y los proveedores según sus políticas.", "- Cuentas antiguas: hasta que se pida su eliminación."],
    ["Reclamaciones", "Puedes reclamar ante la autoridad de protección de datos de donde vives.", "- Unión Europea: " + EU, "- Reino Unido: " + UK],
  ],
  ar: [
    ["المشغّل المسؤول", "لم يُعيَّن بعد مشغّل بالغ مسؤول له بلد وعنوان قانوني لشؤون البيانات. سيُذكر هنا عند تعيينه."],
    ["الأساس القانوني", "حيث يطلب قانونك ذلك: عرض ما تطلبه وحماية الموقع يستندان إلى المصلحة المشروعة، أما موقعك وتذكّر لغتك فيستندان إلى موافقتك التي يمكنك سحبها من المتصفح أو القائمة."],
    ["الحفظ والحذف", "- على جهازك: إلى أن تضغط زر المسح أو تنظف المتصفح.", "- سجلات الطلبات: يحتفظ بها المستضيف ومزودو البيانات للمدد المذكورة في سياساتهم.", "- الحسابات القديمة: إلى أن يُطلب حذفها."],
    ["الشكاوى", "يمكنك تقديم شكوى إلى سلطة حماية البيانات حيث تقيم.", "- الاتحاد الأوروبي: " + EU, "- المملكة المتحدة: " + UK],
  ],
  fr: [
    ["Responsable du service", "Aucun responsable adulte, avec un pays et une adresse légale pour les questions de données, n’a encore été désigné. Il sera indiqué ici dès que ce sera fait."],
    ["Base légale", "Lorsque votre loi l’exige : afficher ce que vous demandez et protéger le site reposent sur l’intérêt légitime ; votre position et la mémorisation de la langue reposent sur votre consentement, que vous pouvez retirer dans le navigateur ou le menu."],
    ["Conservation et suppression", "- Sur votre appareil : jusqu’à ce que vous effaciez ou vidiez le navigateur.", "- Journaux des requêtes : conservés par l’hébergeur et les fournisseurs selon leurs règles.", "- Anciens comptes : jusqu’à la demande de suppression."],
    ["Réclamations", "Vous pouvez saisir l’autorité de protection des données de votre lieu de résidence.", "- Union européenne : " + EU, "- Royaume-Uni : " + UK],
  ],
  pt: [
    ["Operador responsável", "Ainda não foi designado um operador adulto responsável, com país e endereço legal para questões de dados. Ele será indicado aqui quando houver."],
    ["Base legal", "Quando a sua lei exigir: mostrar o que você pede e proteger o site baseiam-se no interesse legítimo; a sua posição e lembrar o idioma baseiam-se no seu consentimento, que pode ser retirado no navegador ou no menu."],
    ["Retenção e exclusão", "- No seu aparelho: até você apagar ou limpar o navegador.", "- Registros de pedidos: guardados pela hospedagem e pelos fornecedores conforme as políticas deles.", "- Contas antigas: até ser pedida a exclusão."],
    ["Reclamações", "Você pode reclamar à autoridade de proteção de dados de onde mora.", "- União Europeia: " + EU, "- Reino Unido: " + UK],
  ],
  hi: [
    ["ज़िम्मेदार संचालक", "डेटा मामलों के लिए देश और कानूनी पते वाला कोई वयस्क ज़िम्मेदार संचालक अभी नियुक्त नहीं हुआ है। नियुक्त होने पर उसका नाम यहाँ दिया जाएगा।"],
    ["कानूनी आधार", "जहाँ आपका कानून माँगता है: आपकी माँगी हुई जानकारी दिखाना और साइट को सुरक्षित रखना वैध हित पर आधारित है; आपकी स्थिति और भाषा याद रखना आपकी सहमति पर, जिसे आप ब्राउज़र या मेनू में वापस ले सकते हैं।"],
    ["रखना और हटाना", "- आपके डिवाइस पर: जब तक आप मिटाएँ या ब्राउज़र साफ़ न करें।", "- अनुरोध लॉग: होस्टिंग और डेटा प्रदाता अपनी नीतियों की अवधि तक रखते हैं।", "- पुराने खाते: हटाने का अनुरोध आने तक।"],
    ["शिकायत", "आप अपने निवास के डेटा संरक्षण प्राधिकरण से शिकायत कर सकते हैं।", "- यूरोपीय संघ: " + EU, "- यूनाइटेड किंगडम: " + UK],
  ],
  vi: [
    ["Đơn vị vận hành chịu trách nhiệm", "Chưa có người trưởng thành chịu trách nhiệm vận hành, kèm quốc gia và địa chỉ pháp lý cho vấn đề dữ liệu. Thông tin sẽ được nêu tại đây khi có."],
    ["Cơ sở pháp lý", "Khi luật nơi bạn yêu cầu: hiển thị nội dung bạn yêu cầu và bảo vệ trang web dựa trên lợi ích hợp pháp; vị trí của bạn và việc ghi nhớ ngôn ngữ dựa trên sự đồng ý, bạn có thể rút lại trong trình duyệt hoặc trình đơn."],
    ["Lưu giữ và xóa", "- Trên thiết bị: đến khi bạn bấm xóa hoặc dọn trình duyệt.", "- Nhật ký yêu cầu: do nhà cung cấp máy chủ và dữ liệu lưu theo chính sách của họ.", "- Tài khoản cũ: đến khi có yêu cầu xóa."],
    ["Khiếu nại", "Bạn có thể khiếu nại với cơ quan bảo vệ dữ liệu nơi bạn sống.", "- Liên minh châu Âu: " + EU, "- Vương quốc Anh: " + UK],
  ],
};
