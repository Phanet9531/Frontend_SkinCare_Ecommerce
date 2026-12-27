import { collection, getCount, query, where } from 'firebase/firestore/lite'
import { app, getCatalogDatabase } from '../src/firebase.js'

const db = await getCatalogDatabase()
console.log(`Cloud Firestore ${app.options.projectId} / (default)`)
for (const name of ['brands', 'categories', 'products']) {
  const ref = collection(db, name)
  const visible = name === 'brands' ? ref : query(ref, where('status', '==', 'active'))
  try {
    const snapshot = await getCount(visible)
    console.log(`${name} = ${snapshot.data().count}`)
  } catch (error) {
    console.error(`${name} could not be read (${error.code || 'connection error'}).`)
    process.exitCode = 1
  }
}
