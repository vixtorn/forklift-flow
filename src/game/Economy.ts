export class Economy {
  private balance = 0

  getBalance(): number {
    return this.balance
  }

  addReward(amount: number): void {
    if (!Number.isInteger(amount) || amount < 0) return
    this.balance += amount
  }

  canSpend(amount: number): boolean {
    return Number.isInteger(amount) && amount >= 0 && this.balance >= amount
  }

  spend(amount: number): boolean {
    if (!this.canSpend(amount)) return false
    this.balance -= amount
    return true
  }
}
