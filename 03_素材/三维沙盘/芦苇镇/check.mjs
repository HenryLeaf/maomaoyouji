import {island} from '../共同营造/资产库/洲岸.mjs'
import {readFileSync} from 'node:fs'
island(JSON.parse(readFileSync('地方.json')))
