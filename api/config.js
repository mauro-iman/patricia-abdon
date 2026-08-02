export default function handler(req, res) {
  const price = Number(process.env.PRICE_ARS || 35000);
  const priceFormatted = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(price);
  res.setHeader("Cache-Control", "public, max-age=300");
  res.status(200).json({ price, priceFormatted });
}
