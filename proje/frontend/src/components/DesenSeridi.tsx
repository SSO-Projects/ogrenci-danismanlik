// Selçuklu çini bordürü esinli ince şerit: lacivert zemin üzerinde sarı sekiz köşeli
// yıldız dizisi. Bölüm geçişlerinde "kurumsal imza" olarak kullanılır; dekoratiftir.
export function DesenSeridi({ className = '' }: { className?: string }) {
  return <div className={`desen-seridi ${className}`} aria-hidden="true" />;
}
