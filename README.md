# Aktar

[English](#english) · [Türkçe](#türkçe) · [Download / İndir — Aktar.html](https://github.com/Bedo-jpg/aktar/raw/refs/heads/main/Aktar.html)

## English

Switch between ChatGPT, Claude and Antigravity without retyping the project brief. Aktar turns your goal, decisions and next task into a Markdown handoff tailored to the assistant you choose.

1. Download **Aktar.html** and open it in a modern browser. Switch from Türkçe to English using the menu at the top.
2. Try the example or choose **New project**. Enter your notes, select an assistant and review the preview.
3. Remove sensitive information. Copy the text into your chat or download a Markdown file.
4. Choose **Save project** before closing the tab. Use **Open** to restore the JSON file later.

### Tools and limits

- **Trim text** keeps the first copy of each paragraph. Top-level Markdown code blocks fenced with three or more backticks or tildes keep their indentation, blank lines and repetitions. An unclosed block is protected to the end of the input. The estimate counts about four characters per token.
- **Quota tracker** lets you record several limits per assistant. Choose **+ Add limit** to track session and weekly usage separately. Each row has its own name, percentage used and reset time. Enter updates manually. Leave unknown percentages blank. Choose **Remove** to delete an extra row.
- **Code check** flags debugger statements, loose equality and empty catch blocks without executing JavaScript. Comments and strings can trigger false positives.
- **DilKontrol** checks nested translation objects with string values. It reports missing, extra or blank entries, type differences and placeholder mismatches.

Aktar runs offline. It does not connect to accounts, fetch chats or send notes to providers. Only the language preference is stored in the browser when available. Project JSON contains notes and quotas in plain text. Temporary tool inputs are discarded unless you add them to the notes. Switching languages leaves your own text unchanged.

### Before closing

A banner shows unsaved project or quota edits and flags temporary text in the tools. Aktar requests a browser warning on close or reload while either remains. Reverting edits clears the project warning. Starting a JSON download also clears it, so check that the download completed. Copy any temporary text you need separately. The browser controls the dialog and may skip it, especially on mobile. There is no autosave.

### Project compatibility

Aktar opens older `aktar-1` projects. With one row per assistant, it still saves in that format. If any assistant has extra rows, it saves as `aktar-2`. Open these files in the updated app. Quotas stay out of Markdown handoffs.

### Reset reminders

The quota tracker highlights a row when the reset time you entered arrives, using the device's local time. The reminder updates while the tracker is open and when you return to it. Check the assistant's account page, update the usage manually and enter the next reset time or clear the date to dismiss the reminder. Aktar leaves the percentage unchanged and sends no background notifications.

The top of the tracker shows the earliest future reset in local time. If several limits reset together, the summary lists each assistant and limit. It updates when you edit a row or the displayed time arrives.

Choose a limit under **Next reset** to focus its usage percentage. The number identifies the row within that assistant, even if two limits share a name. You can also use Tab and Enter. Following a shortcut leaves your data unchanged.

**Roadmap** — Show which limits are already due for a manual update at the top of the tracker.

## Türkçe

ChatGPT, Claude ve Antigravity arasında geçiş yaparken projeyi baştan anlatma. Aktar, amacını, kararlarını ve sıradaki işi seçtiğin asistana göre bir Markdown metninde toplar.

1. **Aktar.html** dosyasını indirip güncel bir tarayıcıda aç. Üst menüden dili seçebilirsin.
2. Örneği dene veya **Yeni proje** ile başla. Notlarını gir, asistanı seç ve önizlemeyi oku.
3. Gizli bilgileri çıkar. Metni kopyalayıp sohbete yapıştır veya Markdown dosyası olarak indir.
4. Sekmeyi kapatmadan önce **Projeyi kaydet** ile JSON dosyasını indir. Sonraki oturumda **Aç** ile geri yükle.

### Araçlar ve sınırları

- **Metin sadeleştir** tekrarlanan paragrafların ilkini korur. En az üç ters tırnak veya yaklaşık işareti (~) ile çevrili üst düzey Markdown kod bloklarında girintiler, boş satırlar ve tekrarlar korunur. Kapanmamış bloklarda koruma metnin sonuna kadar sürer. Token tahmini yaklaşık dört karakteri bir token sayar.
- **Kota takibi** her asistan için birden fazla sınır kaydetmeni sağlar. Oturum ve haftalık kullanım için **+ Sınır ekle** ile ayrı satırlar oluştur. Her satırın adı, kullanım yüzdesi ve yenilenme zamanı bağımsızdır. Değerleri elle güncelle. Bilmediğin yüzdeleri boş bırak. Fazladan bir satırı silmek için **Kaldır** düğmesine bas.
- **Kod kontrolü** JavaScript çalıştırmadan debugger ifadelerini, gevşek eşitliği ve boş catch bloklarını işaretler. Yorumlarda ve dizgilerde yanlış uyarı verebilir.
- **DilKontrol** metin değerleri içeren iç içe JSON nesnelerini karşılaştırır. Eksik, fazla veya boş alanları, tür farklarını ve değişken hatalarını bildirir.

Aktar çevrimdışı çalışır. Hesaplara bağlanmaz, sohbet geçmişini çekmez ve notlarını asistanlara göndermez. Tarayıcı izin verirse yalnızca dil tercihi hatırlanır. Proje JSON dosyasında notlar ve kota kayıtları düz metin olarak saklanır. Araçlara yazdığın geçici metinler ancak notlarına eklersen kaydedilir. Dil seçimi kendi yazdığın metinleri değiştirmez.

### Sekmeyi kapatmadan önce

Üstteki uyarı, kaydedilmemiş proje veya kota değişikliklerini ve araçlardaki geçici metinleri gösterir. Bunlardan biri varsa Aktar, sekmeyi kapatırken veya yenilerken tarayıcıdan onay ister. Değişiklikleri geri aldığında ya da JSON indirmesini başlattığında proje uyarısı kalkar. İndirmenin tamamlandığını kontrol et. Gerekli geçici metinleri ayrıca kopyala. Tarayıcı özellikle mobilde onay penceresini göstermeyebilir. Otomatik kayıt yoktur.

### Proje uyumluluğu

Aktar eski `aktar-1` projelerini açar. Her asistanda tek satır varsa aynı biçimde kaydeder. Herhangi bir asistana ek satır koyarsan dosyayı `aktar-2` biçiminde kaydeder. Bu dosyaları güncel uygulamayla aç. Kotalar Markdown aktarımına eklenmez.

### Yenilenme uyarıları

Girdiğin yenilenme zamanı geldiğinde kota ekranı ilgili satırı işaretler. Aktar cihazın yerel saatini kullanır. Uyarılar ekran açıkken ve geri döndüğünde güncellenir. Hesabındaki kullanımı kontrol edip yüzdeyi elle güncelle. Uyarıyı kaldırmak için bir sonraki yenilenme zamanını gir veya tarihi temizle. Aktar yüzdeyi kendiliğinden değiştirmez ve arka planda bildirim göndermez.

Kota ekranının üstünde en yakın yenilenme zamanı yerel saatle gösterilir. Aynı anda yenilenecek tüm asistanlar ve sınırlar birlikte listelenir. Satırı düzenlediğinde veya gösterilen saat geldiğinde özet güncellenir.

**En yakın yenilenme** altındaki bir sınırı seçerek kullanım yüzdesine geçebilirsin. Aynı adlı sınırları ayırt etmek için her asistanın satırları ayrı ayrı numaralandırılır. Klavyede Tab ve Enter tuşlarını da kullanabilirsin. Kısayol verilerini değiştirmez.

**Yol haritası** — Yenilenme zamanı geçmiş ve elle güncelleme bekleyen sınırları kota ekranının üstünde göstermek.

## Development / Geliştirme

Open `index.html` to work on the source. Rebuild the standalone file before testing. Node.js 22, no packages required.

Kaynakla çalışmak için `index.html` dosyasını aç. Testten önce tek dosyalık sürümü yeniden oluştur. Node.js 22 yeterli, ek paket gerekmez.

```sh
node build.cjs
node --test
```

[MIT](LICENSE) · [DilKontrol](https://github.com/Bedo-jpg/dilkontrol) — [MIT](vendor/LICENSE)
