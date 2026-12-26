export type CaseStudy = {
  slug: string;
  name: string;
  host: string;
  seoTitle: string;
  summary: string;
  kind: string;
  focus: string[];
  sections: { title: string; paragraphs: string[] }[];
  image?: { src: string; alt: string };
  live?: string;
};

export const cases: CaseStudy[] = [
  {
    slug: "uzman-sirketim",
    name: "Uzman Şirketim",
    host: "agency.uzmansirketim.com",
    seoTitle: "Uzman Şirketim kurumsal web sitesi",
    summary: "Bir yazılım ve tasarım ajansının hizmetlerini ve müşteri projelerini anlatan kurumsal web sitesi.",
    kind: "Kurumsal web sitesi",
    focus: ["Hizmet sunumu", "Proje vitrini"],
    live: "https://agency.uzmansirketim.com/tr",
    image: { src: "/assets/uzman.webp", alt: "Uzman Şirketim ajans sitesinin ana sayfası" },
    sections: [
      { title: "Ajansın sunduğu işi anlatmak", paragraphs: [
        "Uzman Şirketim, kurumsal web tasarımı ve özel yazılım gibi farklı ihtiyaçlara yönelik hizmetler sunan bir ajans. Bu çeşitliliği tek bir sayfada sıralamak potansiyel müşterinin hangi hizmetin kendi projesine uyduğunu anlamasını zorlaştırır.",
        "Ajans için geliştirdiğim site iki farklı soruyu karşılıyor. Hizmet sunumu ajansın hangi işleri üstlendiğini açıklıyor. Müşteri projeleri de ziyaretçiye ajansın tamamladığı işleri görme olanağı veriyor."
      ] },
      { title: "Hizmetler ve projeler", paragraphs: [
        "Bir hizmet açıklaması ajansın neler yapabildiğini özetler. Proje vitrini bu açıklamayı somut örneklerle destekler. Bu iki içerik türü farklı güncellenir. Bir hizmetin tanımı değişmeden vitrine yeni bir proje eklenebilir.",
        "Aşağıdaki site bağlantısı, portföydeki ekran görüntüsünün ait olduğu Türkçe sürüme açılır."
      ] },
    ],
  },
  {
    slug: "hur-gazete",
    name: "Hür Gazete",
    host: "hurgazete.com",
    seoTitle: "Hür Gazete haber platformu",
    summary: "Yerel haberleri gündem, ekonomi ve spor gibi başlıklar altında bir araya getiren dijital haber platformu.",
    kind: "Haber platformu",
    focus: ["Yerel haber", "Kategori sayfaları"],
    live: "https://hurgazete.com",
    image: { src: "/assets/gazete.webp", alt: "Hür Gazete ana sayfasında manşetler ve kategori menüsü" },
    sections: [
      { title: "Haber akışı ve konu başlıkları", paragraphs: [
        "Hür Gazete için geliştirdiğim site, yerel haberleri farklı ilgi alanlarına göre ayırıyor. Ana sayfa, son gelişmelere genel bir bakış sunuyor. Gündem, ekonomi ve spor gibi kategoriler, belirli bir konuyu takip eden okuru ilgili haberlere götürüyor.",
        "Haber portalındaki ana sayfa, tek bir manşet değiştiğinde gezinme düzenini değiştirmeden yeni hikâyelere yer açabiliyor. Okur doğrudan bir haber bağlantısıyla geldiğinde kategori yapısı, ilgili konuya geri dönmek için bir başlangıç noktası sunuyor."
      ] },
      { title: "Okuma ve gezinme deneyimi", paragraphs: [
        "Bir haber arşivinde kategori adları okurun gördüğü içeriği öngörmesini sağlar. Okur bir konuyu takip ediyorsa her seferinde ana sayfadaki tüm başlıkları taramadan o konuya gidebilir.",
        "Ekran görüntüsünde haber başlıklarının öncelik sırasını ve kategori menüsünün konumunu görebilirsiniz. Güncel içerik için gazetenin sitesini ziyaret edebilirsiniz."
      ] },
    ],
  },
  {
    slug: "wbox",
    name: "wBox.me",
    host: "wbox.me",
    seoTitle: "wBox.me WhatsApp API entegrasyonu",
    summary: "İşletmelerin WhatsApp mesajlarını kendi uygulamalarına bağlamak için geliştirdiğim API ve otomasyon projesi.",
    kind: "WhatsApp API entegrasyonu",
    focus: ["WebSocket", "Node.js", "API entegrasyonu"],
    sections: [
      { title: "Mesajları işletmenin uygulamasına taşımak", paragraphs: [
        "wBox.me, WhatsApp mesajlarını iş akışlarında kullanmak isteyen işletmeler için geliştirdiğim bir entegrasyon projesi. API, bir uygulamanın mesajlaşma özelliklerini kendi iş akışına bağlayabileceği bir arayüz sağlıyordu.",
        "Mesajların uygulamaya anlık iletilmesi için WebSocket kullandım. Bu bağlantı üzerinden yeni bir mesaj geldiğinde uygulama haberdar olabiliyordu. Uygulamanın sürekli yeni mesaj olup olmadığını sorgulaması gerekmiyordu."
      ] },
      { title: "Bir entegrasyon örneği", paragraphs: [
        "Bir destek uygulamasını düşünün. Yeni mesaj geldiğinde temsilcinin mevcut ekranında bir konuşma kaydı açılması gerekebilir. Bu varsayımsal akışta mesaj olayı, uygulamanın kendi müşteri kaydıyla eşleştirilebilir.",
        "Bu proje notu arşiv niteliğindedir. Benzer bir entegrasyon ihtiyacınız varsa mevcut uygulamanız ve bağlamak istediğiniz kanal üzerinden görüşebiliriz."
      ] },
    ],
  },
];

export function casePath(slug: string) {
  return "/projeler/" + slug;
}

export function caseByProject(link: string) {
  return cases.find((project) => project.host === link?.split("/")[2]);
}
