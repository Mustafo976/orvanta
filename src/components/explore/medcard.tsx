"use client";

import { useSyncExternalStore } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { BLOOD, EMPTY_CARD, noCard, parseCard, readCard, readConsent, watchCard, writeCard, writeConsent, type MedCard } from "@/lib/medcard";

// Asked in the reader's language before anything about health is stored.
const AGREE: Record<string, string> = {
  en: "This is health information. It is saved only in this browser, without encryption. I agree to save it here, and I am 18 or older or a parent agrees.",
  ru: "Это сведения о здоровье. Они сохраняются только в этом браузере, без шифрования. Я согласен(на) хранить их здесь, и мне 18 лет или родитель разрешил.",
  uz: "Bu sog‘liq haqidagi ma’lumot. U faqat shu brauzerda, shifrlanmasdan saqlanadi. Shu yerda saqlashga roziman, yoshim 18 da yoki ota-onam rozi.",
  zh: "这是健康信息，仅以未加密方式保存在此浏览器中。我同意在此保存，并且我已年满18岁或已获得家长同意。",
  es: "Son datos de salud. Se guardan solo en este navegador, sin cifrar. Acepto guardarlos aquí y tengo 18 años o más, o un padre o madre lo autoriza.",
  ar: "هذه معلومات صحية. تُحفظ في هذا المتصفح فقط ومن دون تشفير. أوافق على حفظها هنا، وعمري 18 عامًا أو أكثر أو يوافق أحد والديّ.",
  fr: "Ce sont des données de santé. Elles sont enregistrées uniquement dans ce navigateur, sans chiffrement. J’accepte de les y enregistrer et j’ai 18 ans ou un parent est d’accord.",
  pt: "São dados de saúde. Ficam guardados apenas neste navegador, sem cifragem. Aceito guardá-los aqui e tenho 18 anos ou um responsável autoriza.",
  hi: "यह स्वास्थ्य जानकारी है। यह केवल इस ब्राउज़र में, बिना एन्क्रिप्शन के सहेजी जाती है। मैं इसे यहाँ सहेजने के लिए सहमत हूँ, और मेरी आयु 18 या अधिक है अथवा माता-पिता सहमत हैं।",
  vi: "Đây là thông tin sức khỏe, chỉ được lưu trong trình duyệt này, không mã hóa. Tôi đồng ý lưu tại đây, và tôi từ 18 tuổi trở lên hoặc được cha mẹ đồng ý.",
};

export const useCard = () => parseCard(useSyncExternalStore(watchCard, readCard, noCard));

/** What a rescuer should know, kept on the device and readable without a network. */
export function CardView() {
  const { t, locale } = useI18n();
  const agreed = useSyncExternalStore(watchCard, readConsent, noCard) !== "";
  const card = useCard();
  const set = (field: keyof MedCard, value: string) => writeCard({ ...card, [field]: value });
  const input = (field: keyof MedCard, type = "text") => (
    <label className="ov-field">
      <span>{t(`o.c.${field.replace(/\d$/, "")}`)}</span>
      <input type={type} value={card[field]} disabled={!agreed} maxLength={200} dir={type === "tel" ? "ltr" : "auto"} onChange={(e) => set(field, e.target.value)} />
    </label>
  );
  return (
    <>
      <p className="ov-muted">{t("o.cardNote")} {t("g.cardLocal")}</p>
      <label className="ov-check">
        <input type="checkbox" checked={agreed} onChange={(e) => {
          // Withdrawing the agreement erases what was stored under it.
          if (!e.target.checked && Object.values(card).some(Boolean) && !window.confirm(t("o.cardDelete"))) return;
          writeConsent(e.target.checked); if (!e.target.checked) writeCard(EMPTY_CARD);
        }} />
        <span>{AGREE[locale] ?? AGREE.en}</span>
      </label>
      {input("name")}
      <label className="ov-field">
        <span>{t("o.c.blood")}</span>
        <select className="ov-select" disabled={!agreed} value={card.blood} onChange={(e) => set("blood", e.target.value)} dir="ltr">
          <option value="">—</option>
          {BLOOD.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
      </label>
      {input("allergies")}
      {input("medicines")}
      {input("conditions")}
      {input("contact1")}
      {input("phone1", "tel")}
      {input("contact2")}
      {input("phone2", "tel")}
      {([["contact1", "phone1"], ["contact2", "phone2"]] as const).map(([who, phone]) => card[phone] && (
        <a key={phone} className="ov-big is-red" href={`tel:${card[phone].replace(/[^+\d]/g, "")}`}>📞 <bdi>{card[who] || card[phone]}</bdi></a>
      ))}
      {Object.values(card).some(Boolean) && <button className="ov-big" onClick={() => { if (window.confirm(t("o.cardDelete"))) { writeCard(EMPTY_CARD); writeConsent(false); } }}>🗑️ {t("o.cardDelete")}</button>}
    </>
  );
}
