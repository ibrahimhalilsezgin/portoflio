# Blog otomasyonu

İlk kurulumda tarama ve otomatik yayın kapalıdır. Sunucu içinde sürekli çalışan bir zamanlayıcı yoktur. Eski Gemini, OpenAI ve NVIDIA ayarları kullanılmaz. Eski MongoDB kayıtları silinmez.

## Sunucu

1. Mevcut portföyün MongoDB bağlantısını MONGODB_URI ile yapılandırın. E-posta ve parola girişine geçmek için [yönetici kurulumunu](ADMIN-KURULUM.md) bir kez çalıştırın. Mevcut yönetici kaydı yalnızca terminalde onay verdiğinizde güncellenir. Varsayılan veya paylaşılan bir yönetici parolası kullanmayın. Boş veritabanında admin hesabı otomatik oluşturulmaz.
2. JWT_SECRET, ENCRYPTION_KEY ve CRON_SECRET için birbirinden bağımsız, rastgele, en az 32 karakterlik değerler kullanın. Her biri için ayrı ayrı `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` çalıştırılabilir. Sırları Git’e, sohbetlere veya NEXT_PUBLIC değişkenlerine koymayın. ENCRYPTION_KEY değişirse panelden kaydedilen anahtarlar tekrar girilmelidir.
3. [Groq Free](https://console.groq.com/docs/rate-limits) için GROQ_API_KEY ve [Workers Free](https://developers.cloudflare.com/workers-ai/platform/pricing/) için CLOUDFLARE_ACCOUNT_ID ile CLOUDFLARE_AI_TOKEN tanımlayın. Cloudflare belirtecini ilgili hesap ve Workers AI ile sınırlayın. Alternatif olarak anahtarları yönetim panelinden girin. Panel anahtarları AES-256-GCM ile saklanır ve sunucu ortamına göre önceliklidir. Panelde boş bırakılan alanlar korunur. Hesap kimliği gizli anahtar değildir.
4. Sunucunun HTTPS, MongoDB erişimi ve en fazla 240 saniye sürebilen API görevlerini desteklediğini doğrulayın. Yerel geliştirme için .env.local ve npm run dev kullanılabilir. Üretimde LOCAL_HTTP ayarlamayın. Panel girişi sekiz saat geçerli imzalı çerez kullanır.
5. npm ci, npm run build ve npm start ile çalıştırın. Yeni sürümü yayımlarken eski zamanlayıcıyı çalıştıran süreçleri durdurun. Yeni blogposts indekslerinin (slug, sparse unique topic ve autoSlot) oluştuğunu doğrulayın.

## İlk çalıştırma

- /admin → Blog Otomasyonu → Şimdi tara. Bu işlem AI kullanmaz. Kaynak ve kategori seçimleri birlikte uygulanır. Model çağrıları için ücretsiz hesap onayı gerekir. Önce tek bir taslak oluşturun. Yazılar → İncele bölümünde kaynakları, iddiaları ve önizlemeyi kontrol edin.
- Ücretsiz plan durumu API anahtarından güvenilir biçimde anlaşılmaz. Ücretli projeye bağlı bir anahtar kullanılırsa sağlayıcı ücret yazabilir. Sistemde ücretli plana yükseltme veya farklı bir ücretli servise yönlendirme yoktur. Sağlayıcı hatasında diğer kimlik bilgisi denenir, iki sağlayıcı da başarısız olursa yazı kaydedilmez. Panelde “kayıtlı” ifadesi kimlik bilgilerinin varlığını gösterir, bağlantı testi değildir.
- İş akışı Groq Qwen 3.8 27B ile analiz, Cloudflare GPT-OSS 120B ile yazım, Groq GPT-OSS 120B ile inceleme yapar. Sadece herkese açık RSS içeriği, plan ve yazı metni gönderilir. Yalnız bir sağlayıcı varsa görevleri tek başına yürütür. Modelin doğrulaması hatasız değildir.
- Otomatik taramayı açıp kaydettiğinizde yedi günlük onay dönemi başlar. Sonunda ayrıca otomatik yayını seçip kaydetmeniz gerekir. Eski taslaklar geriye dönük yayımlanmaz. Tek kaynaklı içerik, haftalık özet ve elle başlatılan işlem her zaman taslaktır.
- Varsayılan saatler İstanbul saatiyle 09.00 ve 18.00. Bir saat kaçırılırsa aynı gün sonraki tetiklemede telafi edilir. Günlük en fazla iki otomasyon yazısı üretilir. Manuel taslak üretimi de sayılır. Yönetici tarafından bağımsız girilen yazılara bu sınır uygulanmaz. Pazar son saati haftalık özete ayrılır.
- Son yedi günlük yayınlar her taramada yeniden değerlendirilir. Alan adı ve başlığı eşleşen haberler birleştirilir. Resmî kaynağı veya ikinci kaynağı olmayan, az bilgi içeren ya da 70 puanın altında kalan konular elenir. 85 ve üzeri önceliklidir. Konu oranları hedef niteliğindedir. Otomatik yayın için en az bir resmî kaynak, ikinci yayın ve editör modelinin desteği gerekir. Yeni kaynak bulunan eski yazılar için panelde güncelleme önerisi gösterilir. Eski metin otomatik değiştirilmez.
- Günlükleri panelde izleyin. Altı saat içinde en fazla dört üretim denemesi yapılır. Günlükler 28 gün tutulur. Durdurmak için tarama seçimini kaldırıp kaydedin.

## Cloudflare zamanlayıcısı

Worker yalnızca imzalı erişim sırrını taşıyan HTTPS isteği gönderir. Model anahtarları Next.js sunucusunda kalır. Önce uygulamanın hedef adreste kurulu olduğunu doğrulayın. worker/wrangler.jsonc içindeki EDITOR_URL değerini kontrol edin. Worker hesabında CRON_SECRET değerini Next.js ile aynı olacak şekilde gizli değişken olarak tanımlayın. Worker yayına alınmadan gerçek zamanlama çalışmaz.

~~~sh
npx wrangler deploy --dry-run --config worker/wrangler.jsonc
npx wrangler deploy --config worker/wrangler.jsonc
npx wrangler secret put CRON_SECRET --config worker/wrangler.jsonc
~~~

[Cloudflare Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/) her 30 dakikada bir /api/editor uç noktasını çağırır. Gizli değişken tanımlı değilse tetikleyici istek göndermez. İlk tetikleme sonrasında Son işlemler bölümünü kontrol edin.

## Test

npm run test:editor dış servislere ücretli istek göndermeden çalışır. İki MongoDB testi için EDITOR_TEST_URI yalnızca yeni, izole bir yerel veritabanına işaret etmelidir. Ad biçimi editor_test_ ve ardından benzersiz onaltılık kimliktir. Üretim bağlantısı kullanmayın. Örnek biçim mongodb://127.0.0.1:27017/editor_test_a718cf4.


## Telegram ile yayın onayı

1. Telegram’da [@BotFather](https://t.me/BotFather) üzerinden /newbot ile bu siteye özel bot oluştur. Projenin .env.local dosyasına TELEGRAM_BOT_TOKEN=bot_anahtarın satırını ekle. Anahtarı sohbete veya Git’e koyma.
2. Proje klasöründe `npm run telegram:pair` çalıştır. Verilen özel bağlantıyı 3 dakika içinde kendi hesabında açıp Başlat’a bas. Bağlantıyı paylaşma. TELEGRAM_CHAT_ID otomatik eklenir.
3. Next.js’i yeniden başlat. Yerel denemede ikinci terminalde `npm run telegram:local -- 3188` çalışır kalsın. Port değiştiyse yeni portu yaz. Panelde Yazılar → Taslaklar → Telegram’a gönder ile mevcut taslağı dene.
4. Canlı siteye yeni kodu ve iki ortam değişkenini ekledikten sonra yerel dinleyiciyi durdur. Yalnız kendi doğruladığın alan adıyla `npm run telegram:webhook -- https://ibrahimhalilsezgin.com` çalıştır. Bu işlem botun webhook adresini değiştirir. /api/telegram Telegram’dan HTTPS POST alabilmeli. Bilgisayarın açık kalması gerekmez. Zamanlanmış üretim ayrıca Worker gerektirir.

Otomasyonun ürettiği yeni yazılar eşleşmeden sonra tam metin ve kaynakları içeren TXT dosyası olarak gider. Telegram ayarlarından biri tanımlıyken otomatik yayın durur. Gönderim başarısızsa panelden tekrar gönder. Onayla ve yayımla doğrudan yayına alır. Taslakta bırak yazıyı silmeden o sürümün düğmelerini geçersiz kılar. Düzenlemeden sonra yeniden gönder. Panelden elle yayın hâlâ mümkündür.
