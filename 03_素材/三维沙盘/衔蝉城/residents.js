import {body as catMeasures} from '../共同营造/世界.js'
// Local coordinates in the cat's frame. +z is the nose, y=0 is the floor.
// A fixed body, a turning head and a pair of eyes that can close together.
import * as T from 'three'
import {makeResidents} from '../共同营造/资产库/山城居民.mjs'
export const {contact,resident}=makeResidents(T,catMeasures)
