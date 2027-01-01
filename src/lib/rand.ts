// R1 299
export const rand = (amount: number) => `R${String(Math.round(amount)).replace(/\B(?=(\d{3})+$)/g, ' ')}`;
