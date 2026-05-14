# Day 26 — Decision Maker

30 günde 30 proje serisinin 26. günü. Karar veremeyenler için klasik **spin-the-wheel** çözümü — seçenekleri ekle, çark çevir, rastgele bir tanesini seç.

---

## Konsept

Slide'larda anlatılan problem: çok seçenek, az netlik. Çözüm: kullanıcı seçenekleri ekler (manuel veya preset), çark döner, ibre rastgele bir segmente düşer. Adil bir rastgele seçim, görsel olarak tatmin edici.

---

## Tasarım Dili (seri ile birebir)

`timestamp-converter` ve `nickname-generator` dilini koruyarak:

- **Dark-first**: `#0a0a0c` zemin + üstte hafif radial gradient
- **Tek aksan rengi**: indigo `#6366f1` — primary CTA, focus, sonuç banner'ı, hub
- **Çark renkleri**: aynı indigo ailesinden 12 ton (mor-indigo spektrumu) — tek aksanı koruyarak segment ayrımı sağlar
- **Surface katmanları**: surface, surface-2, surface-3 — yumuşak border + soft shadow
- **Köşeler**: 20px (kart) / 14px (input/segment) / pill (CTA, badge)
- **Tipografi**: Inter 400/500/600/700
- **Micro-interactions**: 180ms ease + spin için 5400ms `cubic-bezier(0.16, 0.84, 0.28, 1)` (natural ease-out)
- **İkonlar**: thin-line inline SVG, stroke 1.5–1.8, 12–18px
- **Pure CSS + CSS custom properties** (Tailwind YOK)
- **Sticky glass header** — backdrop-blur ile

---

## Stack

| Katman | Seçim | Neden |
|---|---|---|
| Framework | React 19 + Vite 5 | Serideki standart |
| Styling | Pure CSS + design tokens | `timestamp-converter` ile aynı |
| State | `useState` + `useMemo` + `useCallback` + `useRef` | Tek dosyada manage edilebilir |
| Persistence | `localStorage` (seçenek listesi) | Sunucu yok, tam client-side |
| Wheel | Inline SVG path arcs + CSS transform | Canvas/library yok |
| Font | Inter (400/500/600/700) | Seri stack'i |

---

## Özellikler

1. **12'ye kadar seçenek** — ekle/sil, localStorage'da kalır
2. **Akıllı spin animasyonu** — 5–7 tam tur + hedef segmente kontrollü iniş
3. **4 hazır preset** — What to eat / Yes-No / Movie night / Workout
4. **Winner highlight** — hem çark segmentinde glow hem options listesinde aksan vurgu
5. **Enter ile hızlı ekleme** — input + Add butonu
6. **Duplicate koruması** (case-insensitive)
7. **Empty state** — 0 seçenekte dashed circle, 2'den azda spin disable
8. **Tamamen klavye ile navigasyon** + `aria-live` sonuç bildirimi
9. **Responsive** — 920px altı tek kolon

---

## Mimari Notlar

### Dosya yapısı
```
decision-maker/
├── index.html
├── package.json
├── vite.config.js
├── README.md
├── PROJECT_NOTES.md  ← bu dosya
└── src/
    ├── main.jsx        (React mount)
    ├── App.jsx         (tüm UI + wheel + spin logic)
    └── styles.css      (design tokens + komponent stilleri)
```

### Çark geometrisi (SVG)
- viewBox: `0 0 400 400`, merkez (200, 200), yarıçap 190
- Her segment SVG path: `M cx cy L startX startY A r r 0 largeArc 1 endX endY Z`
- Açılar: 0° = üst (saat 12), saat yönünde artar
- `polarToCartesian(cx, cy, r, angleDeg)` → SVG y aşağı arttığı için `y = cy - r*cos(angle)`, `x = cx + r*sin(angle)`
- Label pozisyonu: segment ortası, yarıçap %62 (≤2 seçenek için %50)
- Label rotation: tangent (`rotate(midAngle, x, y)`); alt yarıda (90°–270°) +180° flip ile ters okumayı önler
- Tek seçenek edge case → tam daire path (iki yarım arc)

### Spin matematiği
```js
const segmentAngle = 360 / total
const winIdx = Math.floor(Math.random() * total)
const segmentCenter = winIdx * segmentAngle + segmentAngle / 2
const targetMod = (360 - segmentCenter) % 360
const baseRotation = Math.ceil(rotation / 360) * 360
const finalRotation = baseRotation + extraTurns * 360 + targetMod
```
- `baseRotation`: mevcut rotation'ı en yakın 360'a yukarı yuvarlar (geriye spin yapmamak için)
- `extraTurns`: 5–7 ekstra tur (görsel tatmin)
- `targetMod`: segment merkezini ibrenin altına getiren açı
- CSS transition: 5400ms `cubic-bezier(0.16, 0.84, 0.28, 1)` — başta hızlı, sona doğru yavaş

### Renk paleti (çark segmentleri)
Tek aksan kuralını koruyarak indigo ailesinde 12 ton:
```
#4f52d9 #7c5dc5 #3a3d8a #6366f1
#5d4cb8 #8083f7 #4347a3 #a78bfa
#5b4fc2 #3f3795 #6b6fee #4942a8
```
Modulo ile cycle. 12 maksimum seçenek = palet tam kapsar, komşu segment çakışmaz.

### State şeması
```js
{
  options: string[],        // localStorage senkronu
  draft: string,            // input
  rotation: number,         // CSS rotate degree (kümülatif)
  spinning: boolean,        // anim state
  winnerIdx: number | null  // spin sonrası seçilen
}
```

### Erişilebilirlik
- Tüm interactive elementlerde `aria-label`
- `role="img"` + dinamik `aria-label` çarkta
- `aria-live="polite"` result banner'da
- `:focus-visible` indigo ring tüm input/button'larda
- Klavye: input'a Enter ile ekleme, Tab ile tam navigasyon

---

## Yapı / Bileşenler

- **Header** (sticky, glass) — Day 26 badge + başlık + Clear all
- **Wheel card** — pointer + SVG wheel + spin CTA + result banner
- **Options panel** — Add input, Options list, Quick presets
- **Credit footer** — berkindev

---

## Tamamlandı / Test

- `npm install` — temiz
- `npm run build` — temiz (317ms, 10.66kB CSS gzip 2.73kB, 203.22kB JS gzip 63.93kB)
- `npm run dev` — `localhost:5173` HTTP 200 döndü
- Responsive: 920px (panel altta) ve 600px (preset 1 kolon, badge gizli) test edildi
- Klavye ile tam navigasyon mümkün

---

## Sonraki Adımlar (opsiyonel)

- "Remove after pick" toggle — çark seçilen seçeneği listeden silebilsin (tournament mode)
- Spin sonrası confetti / haptic-style flash
- Geçmiş — son N seçim
- Ağırlıklı seçenekler (her seçeneğin "ağırlığı" segment boyutunu değiştirir)
- Paylaşılabilir link — seçenekleri URL hash'inde encode et
