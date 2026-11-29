import { PrismaClient, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database BPK Gundaling Medan...");

  // 1. Staff Users (ADMIN & CASHIER)
  await prisma.user.upsert({
    where: { email: "admin@bpkgundaling.id" },
    update: { role: UserRole.ADMIN, pin: "9999", passwordHash: "admin123" },
    create: {
      name: "Pemilik Gundaling",
      email: "admin@bpkgundaling.id",
      role: UserRole.ADMIN,
      pin: "9999",
      passwordHash: "admin123",
    },
  });

  await prisma.user.upsert({
    where: { email: "kasir1@bpkgundaling.id" },
    update: { role: UserRole.CASHIER, pin: "1234", passwordHash: "kasir123" },
    create: {
      name: "Kasir Utama",
      email: "kasir1@bpkgundaling.id",
      role: UserRole.CASHIER,
      pin: "1234",
      passwordHash: "kasir123",
    },
  });

  // 2. Tables (Meja 01 - Meja 12) dengan tableNumber dan tableToken unik
  for (let i = 1; i <= 12; i++) {
    const tableNumber = String(i).padStart(2, "0");
    await prisma.table.upsert({
      where: { tableNumber },
      update: {},
      create: {
        tableNumber,
        name: `Meja ${tableNumber}`,
        tableToken: `bpk-meja-${tableNumber}`,
        capacity: i <= 8 ? 4 : 6,
      },
    });
  }

  // 3. Categories & Products
  const categoriesData = [
    {
      name: "Paket BPK",
      slug: "paket-bpk",
      sortOrder: 1,
      products: [
        {
          name: "Paket BPK Panggang Komplit",
          description:
            "Babi Panggang Karo renyah disajikan dengan nasi putih, sayur daun ubi tumbuk, kuah sup, dan sambal andaliman.",
          price: 48000,
          notePresets: [
            "Bagian Samcan",
            "Bagian Campur",
            "Daging Saja",
            "Pedas",
            "Sedang",
            "Pisah Kuah",
          ],
          sortOrder: 1,
        },
        {
          name: "Paket BPK Panggang Spesial Samcan",
          description:
            "Potongan samcan pilihan berbumbu khas Karo + nasi + daun ubi tumbuk + kuah kaldu + sambal tuk-tuk/andaliman.",
          price: 55000,
          notePresets: ["Garing", "Pedas", "Sedang", "Tidak Pedas", "Pisah Kuah"],
          sortOrder: 2,
        },
        {
          name: "Paket Saksang Komplit",
          description:
            "Saksang babi rempah khas Medan/Karo + nasi hangat + daun ubi tumbuk + kuah sup.",
          price: 48000,
          notePresets: ["Pedas", "Sedang", "Pakai Gotah", "Tanpa Gotah"],
          sortOrder: 3,
        },
      ],
    },
    {
      name: "Lauk Pauk",
      slug: "lauk-pauk",
      sortOrder: 2,
      products: [
        {
          name: "BPK Panggang Porsi Personal",
          description: "1 porsi daging babi panggang Karo tanpa nasi.",
          price: 40000,
          notePresets: ["Bagian Samcan", "Bagian Campur", "Garing", "Pisah Sambal"],
          sortOrder: 1,
        },
        {
          name: "BPK Panggang Porsi Jumbo (Sharing)",
          description: "Porsi besar untuk 2-3 orang, cocok makan bersama keluarga.",
          price: 115000,
          notePresets: ["Bagian Samcan", "Bagian Campur", "Potong Kecil"],
          sortOrder: 2,
        },
        {
          name: "Saksang Babi Porsi Reguler",
          description: "Olahan daging babi berbumbu andaliman dan rempah Nusantara.",
          price: 40000,
          notePresets: ["Pedas", "Sedang", "Pakai Gotah", "Tanpa Gotah"],
          sortOrder: 3,
        },
        {
          name: "Iga Panggang Madu Karo",
          description: "Iga babi panggang empuk dengan olesan bumbu kecap madu rempah.",
          price: 58000,
          notePresets: ["Matang Sempurna", "Sambal Terpisah"],
          sortOrder: 4,
          isAvailable: false,
        },
      ],
    },
    {
      name: "Sayur & Kuah",
      slug: "sayur-kuah",
      sortOrder: 3,
      products: [
        {
          name: "Daun Ubi Tumbuk Khas Karo",
          description: "Daun singkong tumbuk dimasak dengan santan dan kecombrang.",
          price: 15000,
          notePresets: ["Hangat", "Tambah Cabe Rawit"],
          sortOrder: 1,
        },
        {
          name: "Sup Iga & Sayur Asin",
          description: "Kuah kaldu gurih dengan potongan iga lembut dan sawi asin.",
          price: 32000,
          notePresets: ["Pisah Daun Bawang", "Kuah Panas"],
          sortOrder: 2,
        },
        {
          name: "Kuah Kaldu BPK Ekstra",
          description: "Semangkuk kuah kaldu tulang gurih khas BPK Gundaling.",
          price: 8000,
          notePresets: ["Banyak Daun Bawang", "Tanpa Daun Bawang"],
          sortOrder: 3,
        },
      ],
    },
    {
      name: "Minuman",
      slug: "minuman",
      sortOrder: 4,
      products: [
        {
          name: "Badak Sarsaparilla Dingin",
          description: "Minuman soda legendaris khas Sumatera Utara + es batu.",
          price: 16000,
          notePresets: ["Pakai Es", "Tanpa Es", "Tambah Susu Kental"],
          sortOrder: 1,
        },
        {
          name: "Es Teh Manis Medan",
          description: "Teh pekat khas Medan yang wangi dan menyegarkan.",
          price: 8000,
          notePresets: ["Sedikit Es", "Tawar", "Manis Sedang", "Hangat"],
          sortOrder: 2,
        },
        {
          name: "Jus Martabe (Markisa Terong Belanda)",
          description: "Perpaduan segar markisa dan terong belanda asli Medan.",
          price: 20000,
          notePresets: ["Less Sugar", "Normal Sugar", "Sedikit Es"],
          sortOrder: 3,
        },
        {
          name: "Air Mineral Botol",
          description: "Air mineral 600ml.",
          price: 6000,
          notePresets: ["Dingin", "Suhu Ruang"],
          sortOrder: 4,
        },
      ],
    },
    {
      name: "Tambahan/Ekstra",
      slug: "tambahan-ekstra",
      sortOrder: 5,
      products: [
        {
          name: "Nasi Putih Pulen",
          description: "1 porsi nasi putih hangat.",
          price: 8000,
          notePresets: ["Setengah Porsi", "Nasi Hangat"],
          sortOrder: 1,
        },
        {
          name: "Sambal Andaliman Ekstra",
          description: "Sambal segar khas Batak Karo dengan sensasi getar andaliman.",
          price: 6000,
          notePresets: ["Ekstra Pedas", "Tanpa Jeruk Nipis"],
          sortOrder: 2,
        },
        {
          name: "Kerupuk Kulit / Samcan Crispy",
          description: "Pelengkap renyah untuk makan BPK.",
          price: 15000,
          notePresets: [],
          sortOrder: 3,
        },
      ],
    },
  ];

  for (const cat of categoriesData) {
    const category = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, sortOrder: cat.sortOrder },
      create: {
        name: cat.name,
        slug: cat.slug,
        sortOrder: cat.sortOrder,
      },
    });

    for (const prod of cat.products) {
      const existing = await prisma.product.findFirst({
        where: { categoryId: category.id, name: prod.name },
      });

      if (!existing) {
        await prisma.product.create({
          data: {
            categoryId: category.id,
            name: prod.name,
            description: prod.description,
            price: prod.price,
            notePresets: prod.notePresets,
            sortOrder: prod.sortOrder,
            isAvailable: prod.isAvailable ?? true,
          },
        });
      }
    }
  }

  console.log("Seeding selesai!");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
