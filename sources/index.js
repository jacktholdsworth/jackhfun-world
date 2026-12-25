import './threejs-override.js'
import { Game } from './Game/Game.js'
import consoleLog from './data/consoleLog.js'

if(import.meta.env.VITE_LOG)
    console.log(
        ...consoleLog
    )

const game = new Game()
if(import.meta.env.VITE_GAME_PUBLIC) window.game = game
game.ready.catch(error => { console.error('Jack world initialisation failed', error); document.documentElement.dataset.jackWorldState='error'; document.getElementById('jack-error').hidden=false })
