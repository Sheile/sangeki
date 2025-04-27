// ==UserScript==
// @name         Sangeki
// @namespace    https://sheile.net/sangeki
// @version      2024-05-02
// @description  Utility tool for consecutive playing cup
// @author       sheile
// @match        https://ongeki-net.com/ongeki-mobile/record/playlog/
// @icon         https://www.google.com/s2/favicons?sz=64&domain=ongeki-net.com
// @grant        none
// ==/UserScript==

(async function() {
  'use strict';
  const KEY_PREFIX = 'sheile.net.'
  let disableScrollHook = false

  if (location.href !== 'https://ongeki-net.com/ongeki-mobile/record/playlog/') {
    alert('開いているページが異なるため、プレイ履歴に移動します。\n移動先で再度実行してください。')
    location.href = 'https://ongeki-net.com/ongeki-mobile/record/playlog/'
  }

  const histories = parseHistories()
  const names = histories.map(history => history.name)
  if (localStorage.getItem(KEY_PREFIX + 'music1')) names.push(localStorage.getItem(KEY_PREFIX + 'music1'))
  if (localStorage.getItem(KEY_PREFIX + 'music2')) names.push(localStorage.getItem(KEY_PREFIX + 'music2'))
  if (localStorage.getItem(KEY_PREFIX + 'music3')) names.push(localStorage.getItem(KEY_PREFIX + 'music3'))
  if (localStorage.getItem(KEY_PREFIX + 'music4')) names.push(localStorage.getItem(KEY_PREFIX + 'music4'))
  const uniqueNames = Array.from(new Set(names))

  await initialize()
  createButtonNodes()
  createDialogNodes(uniqueNames.sort())
  await refresh()

  async function initialize() {
    Array.prototype.equals = function (opponent) {
      return this.length == opponent.length && this.every((item, index) => item === opponent[index])
    }
    window.addEventListener('scroll', () => {
      if (disableScrollHook) return
      document.getElementById(KEY_PREFIX + 'results').querySelectorAll('li').forEach(node => {
        node.style.backgroundColor = '#fff'
      })
    })
    window.addEventListener('scrollend', () => {
      disableScrollHook = false
    })

    const scriptLoaded = new Promise((resolve, reject) => {
      const scriptNode = document.createElement('script')
      scriptNode.addEventListener('load', resolve)
      scriptNode.src = 'https://html2canvas.hertzen.com/dist/html2canvas.min.js'
      document.querySelector('head').appendChild(scriptNode)
    })
    const fontLoaded = new Promise((resolve, reject) => {
      const linkNode = document.createElement('link')
      linkNode.addEventListener('load', resolve)
      linkNode.rel = 'stylesheet'
      linkNode.href = 'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0'
      document.querySelector('head').appendChild(linkNode)
    })
    return Promise.all([scriptLoaded, fontLoaded])
  }

  function createButtonNodes() {
    const settingButtonNode = document.createElement('div')
    settingButtonNode.style.position = 'absolute'
    settingButtonNode.style.top = '3px'
    settingButtonNode.style.right = '3px'
    settingButtonNode.style.display = 'block'
    settingButtonNode.style.width = '50px'
    settingButtonNode.style.height = '50px'
    settingButtonNode.style.backgroundColor = '#169ea2'
    settingButtonNode.style.border = 'solid 2px #fff'
    settingButtonNode.style.borderRadius = '14px'
    settingButtonNode.style.boxShadow = '0px 3px 3px #aaa'
    settingButtonNode.style.cursor = 'pointer'
    settingButtonNode.style.color = '#fff'
    settingButtonNode.addEventListener('click', toggleDialog)

    const iconNode = document.createElement('span')
    iconNode.style.position = 'absolute'
    iconNode.style.left = '9px'
    iconNode.style.top = '1px'
    iconNode.style.fontSize = '29px'
    iconNode.style.fontWeight = '300'
    iconNode.className = 'material-symbols-outlined'
    iconNode.textContent = 'emoji_events'

    const textNode = document.createElement('span')
    textNode.style.position = 'absolute'
    textNode.style.left = '7px'
    textNode.style.bottom = '0px'
    textNode.style.fontSize = '7pt'
    textNode.textContent = '3曲通し'

    settingButtonNode.appendChild(iconNode)
    settingButtonNode.appendChild(textNode)

    const originalButtonNode = document.querySelector('a[href="https://ongeki-net.com/ongeki-mobile/home/userOption/"]')
    const wrapperNode = originalButtonNode.parentNode
    wrapperNode.insertBefore(settingButtonNode, originalButtonNode)
  }

  function toggleDialog() {
    const dialogNode = document.getElementById(KEY_PREFIX + 'dialog')
    if (dialogNode.style.display === 'none') {
      dialogNode.style.display = 'block'
    } else {
      const resultsNode = document.getElementById(KEY_PREFIX + 'results')
      const isLocked = Array.from(resultsNode.children).some(node => node.style.backgroundColor !== '#fff')
      const adjustY = dialogNode.getBoundingClientRect().height
      if (isLocked) {
        setTimeout(() => {
          window.scrollBy({ left: 0, top: adjustY, behavior: 'smooth' })
        }, 0)
      }
      dialogNode.style.display = 'none'
    }
  }

  function createDialogNodes(names) {
    // Enable sticky
    const bodyNode = document.querySelector('body')
    bodyNode.style.height = 'auto'

    const dialogNode = document.createElement('div')
    dialogNode.id = KEY_PREFIX + 'dialog'
    dialogNode.style.display = 'none'
    dialogNode.style.position = 'sticky'
    dialogNode.style.top = '0px'
    dialogNode.style.left = 'calc(50% - 480px / 2)'
    dialogNode.style.width = '480px'
    dialogNode.style.zIndex = '999'
    dialogNode.style.backgroundColor = '#fff'
    dialogNode.style.border = 'solid 1px #ccc'

    const headerNode = document.createElement('div')
    headerNode.style.padding = '5px'
    headerNode.style.backgroundColor = '#f1699a'
    headerNode.style.lineHeight = '100%'
    headerNode.style.fontSize = '12pt'
    headerNode.style.fontWeight = 'bold'
    headerNode.style.color = '#fff'
    headerNode.textContent = '3曲通し リザルト一覧'

    const closeButtonNode = document.createElement('button')
    closeButtonNode.className = 'material-symbols-outlined'
    closeButtonNode.style.float = 'right'
    closeButtonNode.style.position = 'relative'
    closeButtonNode.style.right = '-3px'
    closeButtonNode.style.top = '-4px'
    closeButtonNode.style.color = '#fff'
    closeButtonNode.textContent = 'close'
    closeButtonNode.addEventListener('click', toggleDialog)
    headerNode.appendChild(closeButtonNode)

    const contentNode = document.createElement('div')
    contentNode.style.display = 'flex'
    contentNode.style.width = '100%'
    contentNode.style.minHeight = '180px'
    contentNode.style.padding = '5px'
    contentNode.style.flexDirection = 'row'

    const configureNode = document.createElement('div')

    const titleNode = document.createElement('div')
    titleNode.style.marginBottom = '4px'
    titleNode.textContent = '曲選択（順不同）'
    configureNode.appendChild(titleNode)

    configureNode.appendChild(createSelectMusicNode(1, names))
    configureNode.appendChild(createSelectMusicNode(2, names))
    configureNode.appendChild(createSelectMusicNode(3, names))
    configureNode.appendChild(createSelectMusicNode(4, names))

    const createdByNode = document.createElement('div')
    createdByNode.style.position = 'absolute'
    createdByNode.style.bottom = '3px'
    createdByNode.style.fontSize = '10pt'
    createdByNode.style.color = '#aaa'
    createdByNode.textContent = 'Created by: '

    const linkNode = document.createElement('a')
    linkNode.href = 'https://twitter.com/Sheile'
    linkNode.target = '_blank'
    linkNode.style.color = '#aaa'
    linkNode.textContent = '@Sheile'
    createdByNode.appendChild(linkNode)

    configureNode.appendChild(createdByNode)
    

    const resultsNode = document.createElement('ul')
    resultsNode.id = KEY_PREFIX + 'results'
    resultsNode.style.marginLeft = '10px'

    const resultsWrapperNode = document.createElement('div')
    resultsWrapperNode.id = KEY_PREFIX + 'resultsWrapper'
    resultsWrapperNode.style.flex = '1 1 auto'
    resultsWrapperNode.appendChild(resultsNode)

    contentNode.appendChild(configureNode)
    contentNode.appendChild(resultsWrapperNode)

    dialogNode.appendChild(headerNode)
    dialogNode.appendChild(contentNode)

    bodyNode.insertBefore(dialogNode, document.querySelector('.main_wrapper'))
  }
  
  function createSelectMusicNode(index, names) {
    const currentName = localStorage.getItem(KEY_PREFIX + 'music' + index)

    const wrapperNode = document.createElement('div')
    wrapperNode.style.marginLeft = '10px'

    const labelNode = document.createElement('label')
    labelNode.textContent = `${index}曲目`
    labelNode.style.marginRight = '5px'

    const selectNode = document.createElement('select')
    selectNode.id = KEY_PREFIX + 'music' + index
    selectNode.style.marginBottom = '4px'
    selectNode.style.padding = '3px 8px'
    selectNode.style.width = '200px'

    //  4曲目の欄は省略可能
    if (index === 4) {
      const optionNode = document.createElement('option')
      optionNode.textContent = '----'
      optionNode.value = ''
      selectNode.appendChild(optionNode)
    }

    names.forEach(name => {
      const optionNode = document.createElement('option')
      optionNode.textContent = name
      if (name === currentName) { optionNode.selected = true }
      selectNode.appendChild(optionNode)
    })
    selectNode.addEventListener('change', async () => {
      await refresh()
    })
    wrapperNode.appendChild(labelNode)
    wrapperNode.appendChild(selectNode)
    return wrapperNode
  }

  function createResultNode(result) {
    const resultNode = document.createElement('li')
    resultNode.className = 'basic_btn'
    resultNode.style.display = 'flex'
    resultNode.style.flexDirection = 'row'
    resultNode.style.textAlign = 'left'
    resultNode.style.padding = '4px 6px'
    resultNode.style.marginBottom = '6px'

    const contentNode = document.createElement('div')
    contentNode.style.flex = '1 1 auto'

    const scoreNode = document.createElement('div')
    scoreNode.style.fontSize = '16pt'
    scoreNode.style.lineHeight = '100%'
    scoreNode.textContent = result.score.toLocaleString()

    const averageNode = document.createElement('div')
    averageNode.style.color = '#aaa'
    averageNode.style.fontSize = '8pt'
    averageNode.style.lineHeight = '100%'
    averageNode.style.textAlign = 'right'
    averageNode.style.marginBottom = '3px'
    averageNode.textContent = 'Avg. ' + result.average.toLocaleString()

    const startedAt = result.startedAt.replace(/^\d{4}\//, '')
    const finishedAt = result.finishedAt.replace(/^\d{4}\/\d{2}\/\d{2} /, '')
    const timestampNode = document.createElement('div')
    timestampNode.style.color = '#aaa'
    timestampNode.style.fontSize = '8pt'
    timestampNode.style.lineHeight = '100%'
    timestampNode.style.textAlign = 'right'
    timestampNode.textContent = `${startedAt} ～ ${finishedAt}`

    const captureNode = document.createElement('button')
    captureNode.className = 'material-symbols-outlined'
    captureNode.style.flex = '0 0 auto'
    captureNode.style.position = 'relative'
    captureNode.style.right = '-3px'
    captureNode.style.top = '6px'
    captureNode.style.width = '32px'
    captureNode.style.height = '32px'
    captureNode.style.textAlign = 'center'
    captureNode.style.color = '#999'
    captureNode.style.borderRadius = '50%'
    if (navigator.userAgent.includes('iPhone')) {
      captureNode.style.display = 'none'
    }
    captureNode.textContent = 'content_copy'
    captureNode.addEventListener('mouseenter', () => {
      captureNode.style.backgroundColor = '#eee'
    })
    captureNode.addEventListener('mouseleave', () => {
      captureNode.style.backgroundColor = 'transparent'
    })
    captureNode.addEventListener('click', async (event) => {
      event.stopPropagation()

      captureNode.style.top = '7px'
      setTimeout(() => {
        captureNode.style.top = '6px'
      }, 500)

      try {
        //  iPhone以外では必要に応じて画面キャプチャ
        if (!result.blob) {
          await capture(result)
        }
        const data = [new ClipboardItem({ 'image/png': result.blob })]
        await navigator.clipboard.write(data)
      } catch(error) {
        console.log(error)
        const downloadNode = document.createElement('a')
        downloadNode.download = result.score + '.png'
        downloadNode.href = window.URL.createObjectURL(result.blob)
        downloadNode.click()
      } finally {
        captureNode.textContent = 'done'
        captureNode.style.color = '#5ccc00'
        setTimeout(() => {
          captureNode.textContent = 'content_copy'
          captureNode.style.color = '#999'
        }, 1000)
      }
    })

    contentNode.appendChild(scoreNode)
    contentNode.appendChild(averageNode)
    contentNode.appendChild(timestampNode)
    resultNode.appendChild(contentNode)
    resultNode.appendChild(captureNode)

    resultNode.addEventListener('click', async () => {
      //  iPhone SafariではClipboardの書き込み前に非同期処理が行えないため、事前に画像キャプチャ
      if (navigator.userAgent.includes('iPhone') && !result.blob) {
        await capture(result)
        captureNode.style.display = 'block'
      }

      document.getElementById(KEY_PREFIX + 'results').querySelectorAll('li').forEach(node => {
        node.style.backgroundColor = '#fff'
      })
      resultNode.style.backgroundColor = '#fdd'
      scrollToTargetNode(result.lastNode)
    })
    return resultNode
  }

  function scrollToTargetNode(node) {
    const dialogNode = document.getElementById(KEY_PREFIX + 'dialog')
    const adjustY = dialogNode.getBoundingClientRect().height + 10
    disableScrollHook = true
    window.scrollBy({ left: 0, top: node.getBoundingClientRect().top - adjustY, behavior: 'smooth' })
  }

  function parseHistories() {
    return Array.from(document.querySelectorAll('.container3 > hr + div')).reverse().map(node => {
      const timestamp = node.querySelector('span').textContent
      const name = node.querySelector('div').textContent.trim()
      const scoreText = node.querySelector(':is(.technical_score_block, .technical_score_block_new) div:last-child').textContent
      const score = parseInt(scoreText.replaceAll(',', ''))
      return { timestamp, name, score, node }
    })
  }

  async function refresh() {
    const targetNames = [...Array(4)].map((_, n) => {
      const node = document.getElementById(KEY_PREFIX + 'music' + (n + 1))
      localStorage.setItem(KEY_PREFIX + 'music' + (n + 1), node.value)
      return node.value
    }).filter(name => name).sort()

    const results = []
    for (let i = 0; i < histories.length - (targetNames.length - 1); i++) {
      const names = [...Array(targetNames.length).keys()].map(n => histories[i + n].name).sort()
      if (names.equals(targetNames)) {
        const score = [...Array(targetNames.length).keys()].map(n => histories[i + n].score).reduce((sum, n) => sum + n, 0)
        const result = {
          count: targetNames.length,
          startedAt: histories[i].timestamp,
          finishedAt: histories[i + (targetNames.length - 1)].timestamp,
          score: score,
          average: parseInt(score / targetNames.length),
          lastNode: histories[i + (targetNames.length - 1)].node
        }
        results.push(result)
      }
    }
    results.sort((a, b) => b.score - a.score)

    const resultsNode = document.getElementById(KEY_PREFIX + 'results')
    resultsNode.replaceChildren(...results.map(createResultNode))

    if (results.length > 5) {
      Array.from(resultsNode.children).slice(5).forEach(node => node.style.display = 'none')

      const showAllNode = document.createElement('div')
      showAllNode.style.textAlign = 'center'
      showAllNode.style.cursor = 'pointer'
      showAllNode.style.color = '#999'
      showAllNode.textContent = 'すべて表示'

      const showUpTo5Node = document.createElement('div')
      showUpTo5Node.style.textAlign = 'center'
      showUpTo5Node.style.cursor = 'pointer'
      showUpTo5Node.style.display = 'none'
      showUpTo5Node.style.color = '#999'
      showUpTo5Node.textContent = '上位5件を表示'

      showAllNode.addEventListener('click', () => {
        Array.from(resultsNode.children).slice(5).forEach(node => node.style.display = 'flex')
        showAllNode.style.display = 'none'
        showUpTo5Node.style.display = 'block'
      })
      showUpTo5Node.addEventListener('click', () => {
        Array.from(resultsNode.children).slice(5).forEach(node => node.style.display = 'none')
        showAllNode.style.display = 'block'
        showUpTo5Node.style.display = 'none'
      })
      const resultsWrapperNode = document.getElementById(KEY_PREFIX + 'resultsWrapper')
      resultsWrapperNode.appendChild(showAllNode)
      resultsWrapperNode.appendChild(showUpTo5Node)
    }
  }

  async function capture(result) {
    const wrapperNode = document.createElement('div')
    let currentNode = result.lastNode.previousSibling.previousSibling
    const captureSize = result.count === 3 ? 15 : 22
    for (let i = 0; i < captureSize; i++) {
      wrapperNode.appendChild(currentNode.cloneNode(true))
      currentNode = currentNode.nextSibling
    }
    result.lastNode.parentNode.appendChild(wrapperNode)
    const canvas = await html2canvas(wrapperNode, { })
    wrapperNode.remove()
    await new Promise(resolve => {
      canvas.toBlob(async (blob) => {
        result.blob = blob
        resolve()
      })
    })
  }
})();
