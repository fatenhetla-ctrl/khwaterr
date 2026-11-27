export type CommonsImage = {
  id: string;
  title: string;
  imageUrl: string;
  pageUrl: string;
  license: string;
  author: string;
};

const COMMONS_SEARCH_URL =
  'https://mohtaway-video-renderer.onrender.com/commons-search';



function toVisualSearchQuery(query: string): string {
  const clean = query.trim();
  const normalized = clean
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/[\u064B-\u065F\u0670ـ]/g, "")
    .replace(/\s+/g, " ");

  const rules: [string[], string][] = [
    [["قهوه", "بن", "كافيه", "مقهى", "مقهي"], "coffee cafe coffee beans"],
    [["مطعم", "وجبه", "طعام", "اكل", "مطبخ"], "restaurant food dish cooking"],
    [["عقار", "شقه", "منزل", "بيت", "فيلا", "عماره"], "real estate house apartment building"],
    [["سياره للايجار", "سياره للاجر", "للايجار"], "rental car vehicle"],
    [["سياره", "مركبه", "بكب", "بيك اب", "هايلوكس"], "car vehicle pickup truck"],
    [["ملابس", "ازياء", "قميص", "فستان", "احذيه"], "clothing fashion apparel"],
    [["هاتف", "جوال", "موبايل", "سمارت فون"], "smartphone mobile phone"],
    [["حاسوب", "كمبيوتر", "لابتوب"], "computer laptop technology"],
    [["عطر", "عطور", "برفان"], "perfume fragrance"],
    [["مستشفى", "عياده", "طبيب", "طبيه"], "hospital clinic healthcare"],
    [["مدرسه", "طلاب", "تعليم", "جامعه"], "school students education classroom"],
    [["اثاث", "كنبه", "كرسي", "طاوله"], "furniture sofa chair table interior"],
    [["سوبر ماركت", "بقاله", "متجر", "محل"], "supermarket grocery store shopping"],
    [["سفر", "سياحه", "فندق", "شاطئ"], "travel tourism hotel beach"],
    [["زراعه", "مزرعه", "محصول", "نبات"], "agriculture farm crops plants"],
    [["حلويات", "كيك", "شوكولاته", "معجنات"], "dessert cake chocolate bakery"],
    [["رياضه", "كره قدم", "ملعب", "لياقه"], "sports football stadium fitness"],
    [["تجميل", "مكياج", "بشره", "شعر"], "beauty cosmetics skincare haircare"],
    [["هديه", "هدايا", "ورود", "زهور"], "gift flowers bouquet"],
    [["تطبيق", "برنامج", "تقنيه"], "mobile application technology smartphone"],
  ];

  const matches = rules
    .filter(([keywords]) => keywords.some(word => normalized.includes(word)))
    .map(([, terms]) => terms);

  const additions = [...new Set(matches.join(" ").split(/\s+/).filter(Boolean))];

  return [...new Set([clean, ...additions])].join(" ");
}

export async function searchCommonsImages(
  query: string
): Promise<CommonsImage[]> {
  const cleanQuery = toVisualSearchQuery(query);

  if (!cleanQuery) return [];

  let response: Response;

  try {
    response = await fetch(
      `${COMMONS_SEARCH_URL}?q=${encodeURIComponent(cleanQuery)}`,
      { signal: AbortSignal.timeout(25000) }
    );
  } catch (error: any) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new Error('انتهت مهلة الاتصال بخدمة البحث. تحقق من الإنترنت وحاول مجدداً.');
    }

    throw new Error(
      `تعذر اتصال التطبيق بخدمة البحث. تحقق من اتصال الهاتف بالإنترنت. (${error?.message || 'Network error'})`
    );
  }

  if (!response.ok) {
    const details = await response.text().catch(() => '');
    throw new Error(
      `فشل البحث عن الصور (HTTP ${response.status}). ${details.slice(0, 180)}`
    );
  }

  const data = await response.json();

  if (!Array.isArray(data?.images)) {
    throw new Error('استجابة خدمة البحث غير صالحة.');
  }

  return data.images;
}
