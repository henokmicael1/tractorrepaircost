export type BrandContent = {
  slug: string;
  name: string;
  tractorDataUrl: string;
  aliases?: string[];
};

export const brandContent: BrandContent[] = [
  { slug: "kubota", name: "Kubota", tractorDataUrl: "https://www.tractordata.com/farm-tractors/tractor-brands/kubota/kubota-tractors.html" },
  { slug: "john-deere", name: "John Deere", tractorDataUrl: "https://www.tractordata.com/farm-tractors/tractor-brands/johndeere/johndeere-tractors.html", aliases: ["jd", "deere"] },
  { slug: "new-holland", name: "New Holland", tractorDataUrl: "https://www.tractordata.com/farm-tractors/tractor-brands/newholland/newholland-tractors.html" },
  { slug: "kioti", name: "Kioti", tractorDataUrl: "https://www.tractordata.com/farm-tractors/tractor-brands/kioti/kioti-tractors.html" },
  { slug: "massey-ferguson", name: "Massey Ferguson", tractorDataUrl: "https://www.tractordata.com/farm-tractors/tractor-brands/masseyferguson/masseyferguson-tractors.html" },
  { slug: "mahindra", name: "Mahindra", tractorDataUrl: "https://www.tractordata.com/farm-tractors/tractor-brands/mahindra/mahindra-tractors.html" },
  { slug: "case-ih", name: "Case IH", tractorDataUrl: "https://www.tractordata.com/farm-tractors/tractor-brands/caseih/caseih-tractors.html" },
  { slug: "ls", name: "LS", tractorDataUrl: "https://www.tractordata.com/farm-tractors/index.html" },
  { slug: "yanmar", name: "Yanmar", tractorDataUrl: "https://www.tractordata.com/farm-tractors/tractor-brands/yanmar/yanmar-tractors.html" },
];

export function brandContentBySlug(slug: string): BrandContent | null {
  return brandContent.find((brand) => brand.slug === slug) ?? null;
}
