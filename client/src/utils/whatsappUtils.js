export const SHOP_NAME = "InstallMS Mobile Shop"; // You can change this to your real shop name

export const generateWhatsAppLink = (phone, message) => {
  if (!phone) return '#';
  
  // Remove all non-numeric characters (dashes, spaces, etc.)
  let cleanPhone = phone.replace(/\D/g, '');
  
  // If your numbers start with 0 and you need a country code (e.g., Pakistan 92)
  // If it starts with '0', replace '0' with '92'. Adjust this logic based on your country.
  if (cleanPhone.startsWith('0')) {
    cleanPhone = '92' + cleanPhone.substring(1);
  }

  // Encode the message so URLs don't break with spaces/special chars
  const encodedMessage = encodeURIComponent(message);
  
  return `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
};