import assert from 'node:assert/strict'
import test from 'node:test'
import { Conveyor } from '../src/game/Conveyor.ts'
import { Crate } from '../src/game/Crate.ts'
import { Economy } from '../src/game/Economy.ts'
import { StorageRack } from '../src/game/StorageRack.ts'

test('economy only spends valid affordable integer amounts', () => {
  const economy = new Economy()

  economy.addReward(120)
  assert.equal(economy.canSpend(30), true)
  assert.equal(economy.spend(30), true)
  assert.equal(economy.getBalance(), 90)
  assert.equal(economy.spend(31.5), false)
  assert.equal(economy.getBalance(), 90)
})

test('conveyor preserves the deterministic nine-crate shipment sequence', () => {
  const conveyor = new Conveyor()
  const sequence: string[] = []

  for (let shipment = 0; shipment < 9; shipment += 1) {
    for (let step = 0; step < 100 && !conveyor.hasWaitingCrate(); step += 1) conveyor.update(0.1)
    const waitingCrate = conveyor.getWaitingCrate()
    assert.ok(waitingCrate)
    sequence.push(waitingCrate.type)
    assert.equal(conveyor.takeWaitingCrate(), waitingCrate)
    conveyor.setPickupBlocked(false)
  }

  assert.deepEqual(sequence, ['brown', 'brown', 'brown', 'red', 'brown', 'green', 'brown', 'blue', 'brown'])
})

test('rack commit accepts matching empty slots and rejects invalid transactions', () => {
  const rack = new StorageRack()
  const brownSlot = rack.getTargetSlot('brown')
  assert.ok(brownSlot)

  assert.equal(rack.commitPlacement(brownSlot, new Crate('brown')), true)
  assert.equal(rack.getStoredCount(), 1)
  assert.equal(rack.commitPlacement(brownSlot, new Crate('brown')), false)

  const redSlot = rack.getTargetSlot('red')
  assert.ok(redSlot)
  assert.equal(rack.commitPlacement(redSlot, new Crate('brown')), false)
  assert.equal(rack.getStoredCount(), 1)
})
