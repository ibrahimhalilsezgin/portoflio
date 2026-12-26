export type MarketGroup = "randevu" | "sepet";

export type MarketPackage = {
  slug: string;
  name: string;
  seoTitle: string;
  sector: string;
  group: MarketGroup;
  groupLabel: string;
  summary: string;
  stack: string;
  image: { src: string; alt: string };
  demoUrl?: string;
  highlights: string[];
  sections: { title: string; paragraphs: string[] }[];
};

export function marketPath(slug: string): string {
  return `/market/${slug}`;
}

export const marketPackages: MarketPackage[] = [
  {
    slug: "klinik",
    name: "Klinik, Diş ve Estetik Sitesi",
    seoTitle: "Klinik, Diş ve Estetik Kurumsal Web Paketi",
    sector: "Sağlık ve Estetik",
    group: "randevu",
    groupLabel: "Randevulu Sistem",
    summary:
      "6698 sayılı KVKK uyumlu canlı tarih-saat randevu motoru, yeni randevuda sesli admin bildirimi, tedavi dizini ve uzman hekim kadrosuyla anahtar teslim klinik sitesi.",
    stack: "PHP 8 · MySQL · KVKK Randevu · Sesli Panel Uyarısı",
    image: {
      src: "/assets/market/klinik.png",
      alt: "Klinik, Diş ve Estetik kurumsal web sitesi arayüzü",
    },
    demoUrl: "https://demo.ibrahimhalilsezgin.com/?tema=klinik",
    highlights: [
      "Canlı tarih/saat doluluk kontrolü ve aynı saate çakışan randevu engeli",
      "KVKK Aydınlatma Metni (/kvkk), Madde 6 açık rıza kaydı ve tek tıkla anonimleştirme",
      "Admin paneli açıkken yeni randevu geldiğinde durdurulana kadar Türkçe sesli modal uyarısı",
      "Tedaviler, hekim kadrosu, hasta yorumları ve SSS için pratik yönetim paneli",
    ],
    sections: [
      {
        title: "Ne çözüyor?",
        paragraphs: [
          "Klinikler ve güzellik merkezleri reklam bütçesiyle ziyaretçi çekiyor ancak karmaşık veya güvensiz formlar yüzünden hastayı telefonda kaybediyor. İlk ekranda doğrudan tarih ve saat seçtiren yatay randevu şeridi, hem randevuyu panele düşürüyor hem de isteğe bağlı WhatsApp teyit mesajı hazırlıyor.",
          "Yönetim paneli resepsiyonda açık kaldığında yeni randevu düştüğü anda ekranda modal açılır ve durdurulana kadar Türkçe sesli bildirim verir.",
        ],
      },
      {
        title: "Teslimat ve kurulum",
        paragraphs: [
          "Site doğrudan işletmenin kendi alan adına ve hostingine kurulur. Logo, telefon, çalışma saatleri, hekim bilgileri, tedavi listesi ve KVKK veri sorumlusu unvanı işletmeye göre düzenlenip teslim edilir.",
        ],
      },
    ],
  },
  {
    slug: "oto-servis",
    name: "Oto Servis, Ekspertiz ve PPF Sitesi",
    seoTitle: "Oto Servis, Ekspertiz ve Detailing Kurumsal Web Paketi",
    sector: "Otomotiv",
    group: "randevu",
    groupLabel: "Randevulu Sistem",
    summary:
      "Araç marka-model ve işlem seçmeli canlı servis randevusu, şeffaf bakım tarife tablosu, 7/24 acil yol yardım vurgusu ve sesli admin uyarısıyla otomotiv servis sitesi.",
    stack: "PHP 8 · MySQL · Araç Randevu · Yerel SEO",
    image: {
      src: "/assets/market/oto-servis.png",
      alt: "Oto Servis, Ekspertiz ve PPF kurumsal web sitesi arayüzü",
    },
    demoUrl: "https://demo.ibrahimhalilsezgin.com/?tema=oto-servis",
    highlights: [
      "Araç marka, model, işlem ve tarih-saat seçmeli canlı servis/ekspertiz randevusu",
      "Periyodik bakım, ekspertiz ve PPF paketleri için şeffaf fiyat ve kapsam tablosu",
      "Yeni randevuda atölye ekranında durdurulana kadar sesli uyarı modalı",
      "6698 KVKK rıza defteri, dinamik sitemap ve yerel Google arama uyumu",
    ],
    sections: [
      {
        title: "Ne çözüyor?",
        paragraphs: [
          "Google aramalarından gelen sürücüler aracı için net işlem ve hızlı randevu görmek ister. İlk ekrandaki araç ve saat seçici, telefon trafiğini düzenli randevuya çevirir ve çift kayıt çakışmasını engeller.",
        ],
      },
      {
        title: "Teslimat ve kurulum",
        paragraphs: [
          "İşletmenin servis paketleri, çalışma saatleri, acil çekici numarası ve atölye fotoğraflarıyla kendi alan adına kurulur. Bakım ve fiyat güncellemeleri telefondan bile admin panelinden yapılabilir.",
        ],
      },
    ],
  },
  {
    slug: "tadilat",
    name: "Tadilat ve İç Mimarlık Sitesi",
    seoTitle: "Tadilat, Dekorasyon ve İç Mimarlık Kurumsal Web Paketi",
    sector: "Yapı ve Mimarlık",
    group: "randevu",
    groupLabel: "Randevulu Sistem",
    summary:
      "Sürüklenebilir Öncesi/Sonrası dönüşüm vitrini, m² bazlı canlı tadilat bütçe hesaplayıcı, ücretsiz keşif randevusu ve ilçe bazlı yerel SEO yapısıyla yapı firması sitesi.",
    stack: "PHP 8 · MySQL · Öncesi/Sonrası · Keşif Randevusu",
    image: {
      src: "/assets/market/tadilat.png",
      alt: "Tadilat ve İç Mimarlık kurumsal web sitesi Öncesi/Sonrası arayüzü",
    },
    demoUrl: "https://demo.ibrahimhalilsezgin.com/?tema=tadilat",
    highlights: [
      "İlk ekranda dokunmatik ve fareyle sürüklenebilen Öncesi / Sonrası proje karşılaştırması",
      "Kapsam, metrekare ve malzeme segmentine göre canlı tahmini bütçe föyü",
      "KVKK onaylı yerinde keşif randevu takvimi ve sesli admin bildirimi",
      "Hizmet verilen ilçelere göre yapılandırılmış yerel SEO ve şeffaf iş kalemleri",
    ],
    sections: [
      {
        title: "Ne çözüyor?",
        paragraphs: [
          "Evini veya ofisini yeniletecek müşteriler fiyat sürprizinden çekinir ve gerçek işçilik görmek ister. Öncesi/Sonrası sürgüsü güveni ilk saniyede kurar; m² hesaplayıcı ise ciddi müşteriyi tahmini bütçesiyle birlikte keşif randevusuna yönlendirir.",
        ],
      },
      {
        title: "Teslimat ve kurulum",
        paragraphs: [
          "Firmanın gerçek proje fotoğrafları, hizmet verdiği ilçeler ve metrekare fiyat katsayıları ayarlanarak kendi alan adına kurulup teslim edilir.",
        ],
      },
    ],
  },
  {
    slug: "market",
    name: "Market ve Şarküteri Sitesi",
    seoTitle: "Market, Şarküteri ve Mahalle Siparişi Kurumsal Web Paketi",
    sector: "Gıda ve Perakende",
    group: "sepet",
    groupLabel: "WhatsApp Sepetli",
    summary:
      "Haftalık aktüel fırsat vitrini, kategori filtreli günlük fiyat listesi ve canlı TL hesaplı komisyonsuz WhatsApp mahalle sepetiyle perakende sitesi.",
    stack: "PHP 8 · MySQL · WhatsApp Sepet · Aktüel Paneli",
    image: {
      src: "/assets/market/market.png",
      alt: "Market ve Şarküteri kurumsal web sitesi arayüzü",
    },
    demoUrl: "https://demo.ibrahimhalilsezgin.com/?tema=market",
    highlights: [
      "Uygulama komisyonu olmadan canlı TL toplam hesaplayan WhatsApp sipariş sepeti",
      "Haftalık indirimli ürünler için eski/yeni fiyat karşılaştırmalı tezgâh listesi",
      "Siparişler KVKK onaylı olarak hem admin paneline düşer hem WhatsApp’a aktarılır",
      "Esnafın telefonundan saniyeler içinde fiyat ve indirim güncelleyebileceği yönetim paneli",
    ],
    sections: [
      {
        title: "Ne çözüyor?",
        paragraphs: [
          "Yüksek yemek/market uygulaması komisyonları mahalle esnafının kârını eritiyor. Bu paketle müşteriler güncel tezgâh fiyatlarını görüp sepetini hazırlıyor ve tek dokunuşla WhatsApp üzerinden kapıda ödeme siparişi geçiyor.",
        ],
      },
      {
        title: "Teslimat ve kurulum",
        paragraphs: [
          "Ürün kategorileri, teslimat mahalleleri, çalışma saatleri ve WhatsApp sipariş hattı ayarlanarak işletmenin alan adına kurulur.",
        ],
      },
    ],
  },
  {
    slug: "cantaci",
    name: "Çantacı ve Deri Butik Sitesi",
    seoTitle: "Çanta, Deri ve Butik Aksesuar Kurumsal Web Paketi",
    sector: "Moda ve Butik",
    group: "sepet",
    groupLabel: "WhatsApp Sepetli",
    summary:
      "Tam ekran editoryal lookbook vitrini, ürün kartlarında renk/materyal seçimi ve sanal POS karmaşasına girmeden hızlı WhatsApp sipariş çantasıyla butik sitesi.",
    stack: "PHP 8 · MySQL · Lookbook · WhatsApp Sipariş",
    image: {
      src: "/assets/market/cantaci.png",
      alt: "Çantacı ve Deri Butik kurumsal web sitesi arayüzü",
    },
    demoUrl: "https://demo.ibrahimhalilsezgin.com/?tema=cantaci",
    highlights: [
      "Tam ekran koleksiyon vitrini ve 3:4 stüdyo ürün sunumu",
      "Her modelde renk/deri seçimi yaparak siparişe ekleme ve canlı stok videosu isteme",
      "KVKK onaylı sipariş/talep kaydı ve pratik ürün yönetim paneli",
      "Instagram profilinden gelen trafiği doğrudan satışa çeviren hızlı mobil deneyim",
    ],
    sections: [
      {
        title: "Ne çözüyor?",
        paragraphs: [
          "Butikler ve deri atölyeleri Instagram DM içinde fiyat ve renk soruları arasında kayboluyor. Bu yapı modelleri sade bir galeri düzeninde sunar, müşteri rengini seçip sipariş listesini tek seferde WhatsApp’a iletir.",
        ],
      },
      {
        title: "Teslimat ve kurulum",
        paragraphs: [
          "Koleksiyon fotoğrafları, renk seçenekleri, kargo/iade bilgileri ve marka kimliği uyarlanarak alan adınıza kurulur.",
        ],
      },
    ],
  },
];
