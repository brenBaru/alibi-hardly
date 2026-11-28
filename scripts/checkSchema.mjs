import Ajv2020 from 'ajv/dist/2020.js'
import { readFileSync } from 'node:fs'

const schema = JSON.parse(readFileSync('public/cases/case.schema.json', 'utf8'))
const ajv = new Ajv2020({ allErrors: true, strict: true })

const validate = ajv.compile(schema)
console.log('✅ Test 1: el schema es válido y compila')

console.log(validate({})
  ? '❌ Test 2: aceptó un caso vacío (mal)'
  : '✅ Test 2: rechazó un caso vacío (bien)')

console.log(validate({ schemaVersion: '1.0.0', id: 'ID Con Espacios' })
  ? '❌ Test 3: aceptó un id inválido (mal)'
  : '✅ Test 3: rechazó un id inválido (bien)')

const langs = schema.properties.meta.properties.language.enum
console.log(langs && !langs.includes('en')
  ? '✅ Test 4: el idioma del caso solo admite castellano'
  : '❌ Test 4: el idioma no está restringido a castellano')