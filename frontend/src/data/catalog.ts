import { addDays, startOfDay } from '../lib/format'

export type Category = 'jeans' | 'trousers' | 'dress' | 'blazer' | 'coat' | 'shoes'

export type Item = {
  id: string
  orderId: string
  brand: string
  name: { en: string; de: string }
  color: { en: string; de: string }
  size: string
  price: number
  image: string
  category: Category
}

export type Order = {
  id: string
  number: string
  placedDaysAgo: number
  deliveredDaysAgo: number
  paid: boolean
  itemIds: string[]
}

export const items: Item[] = [
  {
    id: 'jeans',
    orderId: 'o-recent',
    brand: 'Even&Odd',
    name: { en: 'Wide leg jeans', de: 'Jeans Wide Leg' },
    color: { en: 'dark blue denim', de: 'dunkelblau' },
    size: 'W28 L34',
    price: 49.99,
    image: '/img/jeans-wide-leg.webp',
    category: 'jeans',
  },
  {
    id: 'dress',
    orderId: 'o-recent',
    brand: 'Anna Field',
    name: { en: 'Satin midi dress', de: 'Satin-Midikleid' },
    color: { en: 'sage', de: 'salbei' },
    size: 'M',
    price: 59.99,
    image: '/img/dress-midi.webp',
    category: 'dress',
  },
  {
    id: 'blazer',
    orderId: 'o-recent',
    brand: 'Anna Field',
    name: { en: 'Wool blazer', de: 'Wollblazer' },
    color: { en: 'camel', de: 'camel' },
    size: '38',
    price: 119.95,
    image: '/img/blazer-wool.webp',
    category: 'blazer',
  },
  {
    id: 'sneakers',
    orderId: 'o-recent',
    brand: 'Even&Odd',
    name: { en: 'Leather trainers', de: 'Sneaker low aus Leder' },
    color: { en: 'white', de: 'weiß' },
    size: '39',
    price: 69.99,
    image: '/img/sneakers-white.webp',
    category: 'shoes',
  },
  {
    id: 'trousers',
    orderId: 'o-autumn',
    brand: 'Anna Field',
    name: { en: 'Pleated trousers', de: 'Bundfaltenhose' },
    color: { en: 'grey melange', de: 'grau meliert' },
    size: '38',
    price: 45.99,
    image: '/img/trousers-pleated.webp',
    category: 'trousers',
  },
  {
    id: 'coat',
    orderId: 'o-autumn',
    brand: 'Even&Odd',
    name: { en: 'Double-breasted wool coat', de: 'Zweireihiger Wollmantel' },
    color: { en: 'navy', de: 'navy' },
    size: 'S',
    price: 129.99,
    image: '/img/coat-long.webp',
    category: 'coat',
  },
]

export const orders: Order[] = [
  { id: 'o-recent', number: '10105839271', placedDaysAgo: 6, deliveredDaysAgo: 3, paid: false, itemIds: ['jeans', 'dress', 'blazer', 'sneakers'] },
  { id: 'o-autumn', number: '10104410958', placedDaysAgo: 52, deliveredDaysAgo: 49, paid: true, itemIds: ['trousers', 'coat'] },
]

export const RETURN_DAYS = 30

export function itemById(id: string): Item | undefined {
  return items.find((i) => i.id === id)
}

export function orderById(id: string): Order | undefined {
  return orders.find((o) => o.id === id)
}

export function orderDates(order: Order, now: Date) {
  const today = startOfDay(now)
  const delivered = addDays(today, -order.deliveredDaysAgo)
  return {
    placed: addDays(today, -order.placedDaysAgo),
    delivered,
    returnBy: addDays(delivered, RETURN_DAYS),
    returnOpen: order.deliveredDaysAgo <= RETURN_DAYS,
  }
}

export function orderTotal(order: Order): number {
  return order.itemIds.reduce((sum, id) => sum + (itemById(id)?.price ?? 0), 0)
}

export function isFixable(item: Item): boolean {
  return item.category !== 'shoes'
}
