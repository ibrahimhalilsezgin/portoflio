# Yönetim paneli

## İlk kurulum

1. Masaüstündeki portoflio klasöründe `.env.local` dosyasını açın. İlk iki satır grubunda MONGODB_URI için veritabanı adını içeren bağlantı adresini, ADMIN_EMAIL için yönetici adresini girin. Bu adres profilin herkese açık iletişim adresinden bağımsızdır.
2. `Admin-Kurulum.cmd` dosyasına çift tıklayın. Bir yönetici zaten varsa önce veritabanını ve e-postayı doğrulayın. EVET yazmak mevcut yöneticinin giriş bilgilerini değiştirir ve önceki oturumları kapatır. Profil, yazı ve projelere dokunulmaz. Var olan canlı hesabı etkilememek için deneme yaparken ayrı veritabanı kullanın.
3. En az 15 karakter, en fazla 72 UTF-8 bayt uzunluğunda bir parola belirleyip iki kez girin. Girişler ekranda görünmez. Parola dosyaya yazılmaz. Veritabanında bcrypt özeti saklanır.
4. Sunucu hazır olduğunda [yerel paneli](http://127.0.0.1:3188/admin) açın. Giriş e-posta ve parola ile yapılır. E-postayla kod gönderilmez.
5. Sonraki yerel çalıştırmalarda kurulum dosyasını yeniden çalıştırmayın. Proje klasöründe `npm run dev -- --hostname 127.0.0.1 --port 3188` yeterlidir. Giriş adresini değiştirmek veya parolayı sıfırlamak için sunucuya erişimi olan kişi `npm run admin:setup` çalıştırabilir.

## Blog sağlayıcıları

Panelde Blog otomasyonu altında Groq API anahtarı, Cloudflare hesap kimliği ve Workers AI belirtecini girin. Bu bilgiler giriş için gerekmez. Ücretsiz planları doğrulayıp kaydedin. Önce Şimdi tara, sonra Taslak oluştur düğmesini deneyin. [Zamanlayıcı ve limitler](BLOG-OTOMASYONU.md).

## Yayına geçerken

- Proje kökündeki .env.local yalnızca yerel kullanım içindir, Git tarafından yok sayılır. Anahtarları paylaşmayın.
- Sunucuda aynı veritabanı için MONGODB_URI, JWT_SECRET, ENCRYPTION_KEY ve CRON_SECRET değerlerini güvenli ortam değişkenleri olarak tanımlayın. Yönetici e-postası kurulumda veritabanına yazılır. ADMIN_EMAIL değişkeni yalnızca kurulum aracında kullanılır.
- Mevcut sunucuda kayıtlı anahtarları koruyun. Özellikle panelden kaydedilmiş sağlayıcı belirteçleri, kaydedildikleri ENCRYPTION_KEY ile okunur. Worker tarafında yalnızca aynı CRON_SECRET gereklidir. LOCAL_HTTP değerini canlı ortamda kullanmayın.
- Yönetici hesabı ve blog yönetimi aynı oturumu kullanır. Oturum sekiz saat sürer. Çıkış yapıldığında ilgili oturum sunucuda da iptal edilir.


Vercel Production ortamında MONGODB_URI mevcut canlı veritabanını kullanır. Yönetici hesabı portfolio_admins koleksiyonunda tutulur. Yerel admins koleksiyonu ve yerel veritabanı ayrıdır.
