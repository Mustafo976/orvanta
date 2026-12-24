"use client";

import { useSyncExternalStore } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { BLOOD, EMPTY_CARD, noCard, parseCard, readCard, watchCard, writeCard, type MedCard } from "@/lib/medcard";

export const useCard = () => parseCard(useSyncExternalStore(watchCard, readCard, noCard));

/** What a rescuer should know, kept on the device and readable without a network. */
export function CardView() {
  const { t } = useI18n();
  const card = useCard();
  const set = (field: keyof MedCard, value: string) => writeCard({ ...card, [field]: value });
  const input = (field: keyof MedCard, type = "text") => (
    <label className="ov-field">
      <span>{t(`o.c.${field.replace(/\d$/, "")}`)}</span>
      <input type={type} value={card[field]} maxLength={200} dir={type === "tel" ? "ltr" : "auto"} onChange={(e) => set(field, e.target.value)} />
    </label>
  );
  return (
    <>
      <p className="ov-muted">{t("o.cardNote")} {t("g.cardLocal")}</p>
      {input("name")}
      <label className="ov-field">
        <span>{t("o.c.blood")}</span>
        <select className="ov-select" value={card.blood} onChange={(e) => set("blood", e.target.value)} dir="ltr">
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
      {Object.values(card).some(Boolean) && <button className="ov-big" onClick={() => { if (window.confirm(t("o.cardDelete"))) writeCard(EMPTY_CARD); }}>🗑️ {t("o.cardDelete")}</button>}
    </>
  );
}
