import SCHOOL_UNITS from '../data/schoolUnits.json'
import {
  BABY_SHOWER_MODE,
  getGiftAvailability,
  getGiftBrand,
  getGiftSize,
} from './babyShower'
import { getAllListeningEntries, getListeningEntrySummary } from './firebaseListening'

const PAGE_WIDTH = 210
const PAGE_HEIGHT = 297
const MARGIN = 15
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2
const SCHOOL_BY_CODE = new Map(SCHOOL_UNITS.map((unit) => [unit.codSec, unit]))

const cleanText = (value, fallback = '—') => {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim()
  return text || fallback
}

const getOptionLabel = (option) => (typeof option === 'string' ? option : option?.label)
const getOptionTitles = (option) => (Array.isArray(option?.titles) ? option.titles : [])
const getSubChoiceIndexes = (entry) => (
  Array.isArray(entry.subChoiceIndexes)
    ? entry.subChoiceIndexes
    : Number.isInteger(entry.subChoiceIndex)
      ? [entry.subChoiceIndex]
      : []
)

const getOccupation = (entry) => (
  entry.occupation === 'Outro' && entry.otherOccupation
    ? `Outro: ${entry.otherOccupation}`
    : cleanText(entry.occupation)
)

const getSchool = (entry) => {
  const school = SCHOOL_BY_CODE.get(entry.schoolId)
  return school ? `${school.name} · ${school.municipality}` : '—'
}

const toDate = (value) => {
  if (!value) return null
  if (typeof value.toDate === 'function') return value.toDate()
  if (typeof value.toMillis === 'function') return new Date(value.toMillis())
  if (typeof value.seconds === 'number') return new Date(value.seconds * 1000)
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

const formatDateTime = (value) => {
  const date = toDate(value)
  return date
    ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(date)
    : '—'
}

const formatPercentage = (count, total) => (total ? `${Math.round((count / total) * 100)}%` : '0%')

const loadBahiaLogo = async () => {
  const response = await fetch(`${import.meta.env.BASE_URL}logo-governo-bahia.png`)
  if (!response.ok) throw new Error('Não foi possível carregar a logo do Governo da Bahia.')
  const image = await response.blob()

  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error ?? new Error('Não foi possível ler a logo do Governo da Bahia.'))
    reader.readAsDataURL(image)
  })
}

const getFilename = (title) => {
  const slug = cleanText(title, 'escuta')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `resultados-${slug || 'escuta'}.pdf`
}

const getEntryVote = (entry, options, mode) => {
  const option = options[entry.choiceIndex]
  if (!option) return { choice: 'Opção não identificada', details: '—' }

  const choice = cleanText(getOptionLabel(option), 'Opção não identificada')
  const details = mode === 'vote'
    ? getSubChoiceIndexes(entry)
      .map((index) => getOptionTitles(option)[index])
      .filter(Boolean)
      .join('; ')
    : ''
  return { choice, details: cleanText(details) }
}

const drawRunningHeader = (pdf, form) => {
  const pageNumber = pdf.internal.getCurrentPageInfo().pageNumber
  if (pageNumber === 1) return
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(8)
  pdf.setTextColor(82, 74, 94)
  pdf.text(form.mode === BABY_SHOWER_MODE ? 'LISTA DE PRESENTES' : 'RESULTADOS DA ESCUTA', MARGIN, 10)
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(8)
  pdf.setTextColor(80, 80, 80)
  const lines = pdf.splitTextToSize(cleanText(form.title), CONTENT_WIDTH - 47)
  pdf.text(lines[0] ?? '', PAGE_WIDTH - MARGIN, 10, { align: 'right' })
  pdf.setDrawColor(220, 216, 225)
  pdf.line(MARGIN, 13, PAGE_WIDTH - MARGIN, 13)
  pdf.setTextColor(0, 0, 0)
}

const drawFooter = (pdf) => {
  const totalPages = pdf.getNumberOfPages()
  for (let page = 1; page <= totalPages; page += 1) {
    pdf.setPage(page)
    pdf.setDrawColor(220, 216, 225)
    pdf.line(MARGIN, PAGE_HEIGHT - 11, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 11)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(8)
    pdf.setTextColor(105, 100, 110)
    pdf.text('CloudSpeak · Relatório de resultados', MARGIN, PAGE_HEIGHT - 6)
    pdf.text(`${page} / ${totalPages}`, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 6, { align: 'right' })
  }
}

export const downloadListeningResultsPdf = async (form) => {
  const [entries, summary, logoData, { jsPDF }, { default: autoTable }] = await Promise.all([
    getAllListeningEntries(form.id),
    getListeningEntrySummary(form.id, form.options ?? [], form.mode ?? 'open'),
    loadBahiaLogo(),
    import('jspdf'),
    import('jspdf-autotable'),
  ])

  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  const isVote = form.mode === 'vote' || form.mode === 'vote_simple'
  const isBaby = form.mode === BABY_SHOWER_MODE
  const generatedAt = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date())

  pdf.addImage(logoData, 'PNG', MARGIN, 7, 42, 18.2)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(8)
  pdf.setTextColor(45, 54, 64)
  pdf.text('GOVERNO DO ESTADO DA BAHIA', PAGE_WIDTH - MARGIN, 12, { align: 'right' })
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(8)
  pdf.setTextColor(95, 98, 102)
  pdf.text('SECRETARIA DA EDUCAÇÃO', PAGE_WIDTH - MARGIN, 18, { align: 'right' })
  pdf.setDrawColor(31, 57, 78)
  pdf.setLineWidth(0.8)
  pdf.line(MARGIN, 30, PAGE_WIDTH - MARGIN, 30)
  pdf.setDrawColor(231, 173, 45)
  pdf.setLineWidth(0.5)
  pdf.line(MARGIN, 31.4, PAGE_WIDTH - MARGIN, 31.4)

  pdf.setTextColor(74, 48, 102)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(9)
  pdf.text(isBaby ? 'RELATÓRIO · LISTA DE PRESENTES' : 'RELATÓRIO INSTITUCIONAL · RESULTADOS DA ESCUTA', MARGIN, 40)
  pdf.setTextColor(30, 29, 32)
  pdf.setFontSize(17)
  const titleLines = pdf.splitTextToSize(cleanText(form.title), CONTENT_WIDTH)
  pdf.text(titleLines, MARGIN, 49)

  let cursorY = 49 + titleLines.length * 7 + 5
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(9)
  pdf.setTextColor(82, 80, 86)
  pdf.text(`Status: ${form.status === 'closed' ? 'Encerrada' : 'Recebendo respostas'}  ·  Gerado em ${generatedAt}`, MARGIN, cursorY)
  cursorY += 6
  const modeLabel = form.mode === 'vote'
    ? 'Votação por tema e título'
    : form.mode === 'vote_simple'
      ? 'Votação simples'
      : isBaby
        ? 'Chá de fraldas · lista de presentes'
        : 'Ideias abertas'
  pdf.text(
    `Formato: ${modeLabel}  ·  ${summary.total} ${isBaby ? 'reserva(s)' : isVote ? 'voto(s)' : 'contribuição(ões)'}`,
    MARGIN,
    cursorY,
  )
  cursorY += 7

  if (form.topicPrompt) {
    pdf.setTextColor(35, 34, 38)
    pdf.setFont('helvetica', 'bold')
    pdf.text(isBaby ? 'Mensagem de convite' : 'Pergunta orientadora', MARGIN, cursorY)
    cursorY += 4.5
    pdf.setFont('helvetica', 'normal')
    const questionLines = pdf.splitTextToSize(cleanText(form.topicPrompt), CONTENT_WIDTH)
    pdf.text(questionLines, MARGIN, cursorY)
    cursorY += questionLines.length * 4.2 + 3
  }

  if (form.introduction) {
    pdf.setTextColor(82, 80, 86)
    const introLines = pdf.splitTextToSize(cleanText(form.introduction), CONTENT_WIDTH)
    pdf.text(introLines, MARGIN, cursorY)
    cursorY += introLines.length * 4.2 + 5
  }

  pdf.setDrawColor(220, 216, 225)
  pdf.line(MARGIN, cursorY, PAGE_WIDTH - MARGIN, cursorY)
  cursorY += 8

  const addSection = (label) => {
    const previousY = pdf.lastAutoTable?.finalY ?? cursorY
    pdf.setTextColor(54, 42, 69)
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(11)
    const lines = pdf.splitTextToSize(label, CONTENT_WIDTH)
    const sectionHeight = lines.length * 5 + 1
    const minimumTableHeight = 16
    if (previousY + 8 + sectionHeight + minimumTableHeight > PAGE_HEIGHT - 17) {
      pdf.addPage()
      cursorY = 21
    } else {
      cursorY = previousY + 8
    }
    pdf.text(lines, MARGIN, cursorY)
    cursorY += sectionHeight
  }

  const addTable = (headers, rows, columnStyles = {}, highlightRowIndexes = []) => {
    autoTable(pdf, {
      startY: cursorY,
      head: [headers],
      body: rows,
      margin: { left: MARGIN, right: MARGIN, top: 18, bottom: 17 },
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        cellPadding: 2.3,
        textColor: [35, 34, 38],
        lineColor: [221, 218, 225],
        lineWidth: 0.2,
        overflow: 'linebreak',
        valign: 'top',
      },
      headStyles: {
        fillColor: [74, 48, 102],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      alternateRowStyles: { fillColor: [248, 247, 250] },
      columnStyles,
      rowPageBreak: 'avoid',
      didParseCell: (data) => {
        if (data.section === 'body' && highlightRowIndexes.includes(data.row.index)) {
          Object.assign(data.cell.styles, {
            fillColor: [255, 246, 214],
            textColor: [83, 54, 9],
            fontStyle: 'bold',
          })
        }
      },
      didDrawPage: () => drawRunningHeader(pdf, form),
    })
    cursorY = pdf.lastAutoTable.finalY + 2
  }

  if (isBaby) {
    const availability = getGiftAvailability(form.giftCounts, form.giftLimits)
    const giftBrandCounts = summary.giftBrandCounts ?? {}
    const pixCount = summary.pixCount ?? 0
    const totalReserved = availability.reduce((total, item) => total + item.reserved, 0)
    const totalLimit = availability.reduce((total, item) => total + item.limit, 0)
    const totalRemaining = availability.reduce((total, item) => total + item.remaining, 0)

    addSection('Resumo da lista de presentes')
    addTable(
      ['Indicador', 'Resultado'],
      [
        ['Reservas registradas', `${summary.total} (${pixCount} via Pix · ${summary.total - pixCount} fralda(s))`],
        ['Fraldas reservadas', `${totalReserved} de ${totalLimit} disponíveis`],
        ['Fraldas restantes', String(totalRemaining)],
        ...(form.pixKey
          ? [['Chave Pix', `${form.pixKey}${form.pixName ? ` · ${form.pixName}` : ''}`]]
          : []),
      ],
      { 0: { cellWidth: 48, fontStyle: 'bold' } },
      [0, 1],
    )

    addSection('Disponibilidade por tamanho')
    addTable(
      ['Tamanho', 'Faixa', 'Huggies', 'Pampers', 'Reservadas', 'Disponíveis'],
      availability.map((item) => [
        `${item.label} · ${item.name}`,
        item.hint,
        String(giftBrandCounts[item.id]?.Huggies ?? 0),
        String(giftBrandCounts[item.id]?.Pampers ?? 0),
        `${item.reserved} de ${item.limit}`,
        item.isFull ? 'Esgotado' : String(item.remaining),
      ]),
      {
        0: { cellWidth: 35 },
        1: { cellWidth: 26 },
        2: { cellWidth: 20, halign: 'right' },
        3: { cellWidth: 20, halign: 'right' },
        4: { cellWidth: 28, halign: 'right' },
        5: { cellWidth: 27, halign: 'right' },
      },
    )

    if (entries.length) {
      const sectorMap = new Map()
      entries.forEach((entry) => {
        const sector = cleanText(entry.sector, 'Não informado')
        sectorMap.set(sector, (sectorMap.get(sector) ?? 0) + 1)
      })
      const sectors = [...sectorMap.entries()].sort((left, right) => right[1] - left[1])
      addSection('Reservas por setor')
      addTable(
        ['Setor', 'Reservas', '% do total'],
        sectors.map(([sector, count]) => [
          sector,
          String(count),
          formatPercentage(count, summary.total),
        ]),
        {
          1: { cellWidth: 26, halign: 'right' },
          2: { cellWidth: 24, halign: 'right' },
        },
      )

      addSection('Presentes reservados')
      addTable(
        ['Participante', 'Setor', 'Presente', 'Reservado em'],
        entries.map((entry) => {
          const brand = getGiftBrand(entry.brand)
          const size = getGiftSize(entry.size)
          return [
            cleanText(entry.name),
            cleanText(entry.sector),
            entry.giftType === 'pix'
              ? 'Contribuição via Pix'
              : `${brand?.name ?? cleanText(entry.brand)} · ${size ? `Tamanho ${size.label} (${size.name})` : cleanText(entry.size)}`,
            formatDateTime(entry.createdAt),
          ]
        }),
        {
          0: { cellWidth: 38 },
          1: { cellWidth: 42 },
          3: { cellWidth: 31 },
        },
      )
    } else {
      addSection('Presentes reservados')
      addTable(['Resultado'], [['Nenhuma reserva foi registrada nesta lista de presentes.']])
    }
  } else if (isVote) {
    const rankedOptions = (summary.optionCounts ?? [])
      .map((option, index) => ({ ...option, index }))
      .sort((left, right) => right.count - left.count)
    const leadingOptionCount = rankedOptions[0]?.count ?? 0
    const leadingOptions = leadingOptionCount
      ? rankedOptions.filter((option) => option.count === leadingOptionCount)
      : []
    const titleCandidates = []

    if (form.mode === 'vote') {
      rankedOptions.forEach((option) => {
        ;(summary.subOptionCounts?.[option.index] ?? []).forEach((title) => {
          if (title.count > 0) titleCandidates.push({
            ...title,
            theme: option.label,
            themeCount: option.count,
          })
        })
      })
    }
    const leadingTitleCount = Math.max(0, ...titleCandidates.map((title) => title.count))
    const leadingTitles = titleCandidates.filter((title) => title.count === leadingTitleCount)

    addSection('Destaques da votação')
    const highlightRows = summary.total
      ? [
        ['Votos registrados', String(summary.total)],
        [
          form.mode === 'vote'
            ? (leadingOptions.length > 1 ? 'Eixos mais votados' : 'Eixo vencedor')
            : (leadingOptions.length > 1 ? 'Opções mais votadas' : 'Opção mais votada'),
          leadingOptions.length
            ? leadingOptions.map((option) => `${cleanText(option.label)} · ${option.count} voto(s) · ${formatPercentage(option.count, summary.total)} do total`).join('\n')
            : 'Sem votos registrados',
        ],
        ...(leadingTitles.length ? [[
          leadingTitles.length > 1 ? 'Temas mais escolhidos' : 'Tema vencedor',
          leadingTitles.map((title) => `${cleanText(title.label)} · ${title.count} voto(s) · ${formatPercentage(title.count, title.themeCount)} do eixo ${cleanText(title.theme)}`).join('\n'),
        ]] : []),
      ]
      : [['Votos registrados', 'Nenhum voto foi registrado nesta escuta.']]
    addTable(['Indicador', 'Resultado'], highlightRows, {
      0: { cellWidth: 43, fontStyle: 'bold' },
    }, summary.total
      ? [1, ...(leadingTitles.length ? [2] : [])]
      : [])

    if (form.mode === 'vote') {
      addSection('Resultado por eixo')
      addTable(
        ['Posição', 'Eixo', 'Votos', '% do total'],
        rankedOptions.map((option, index) => [
          String(index + 1),
          cleanText(option.label),
          String(option.count),
          formatPercentage(option.count, summary.total),
        ]),
        {
          0: { cellWidth: 17, halign: 'center' },
          2: { cellWidth: 22, halign: 'right' },
          3: { cellWidth: 24, halign: 'right' },
        },
      )

      rankedOptions.forEach((option) => {
        const titles = (summary.subOptionCounts?.[option.index] ?? [])
          .sort((left, right) => right.count - left.count)
        addSection(`Temas do eixo: ${cleanText(option.label)} · ${option.count} voto(s) · ${formatPercentage(option.count, summary.total)} do total`)
        addTable(
          ['Posição', 'Tema escolhido', 'Votos', '% dos votos do eixo'],
          titles.length
            ? titles.map((title, index) => [
              String(index + 1),
              cleanText(title.label),
              String(title.count),
              formatPercentage(title.count, option.count),
            ])
            : [['—', 'Nenhum título configurado para este tema.', '0', '0%']],
          {
            0: { cellWidth: 17, halign: 'center' },
            2: { cellWidth: 22, halign: 'right' },
            3: { cellWidth: 34, halign: 'right' },
          },
        )
      })
    } else {
      addSection('Resultado por opção')
      addTable(
        ['Posição', 'Opção', 'Votos', '% do total'],
        rankedOptions.map((option, index) => [
          String(index + 1),
          cleanText(option.label),
          String(option.count),
          formatPercentage(option.count, summary.total),
        ]),
        {
          0: { cellWidth: 17, halign: 'center' },
          2: { cellWidth: 22, halign: 'right' },
          3: { cellWidth: 24, halign: 'right' },
        },
      )
    }

    const occupations = (summary.occupationCounts ?? []).filter((item) => item.count > 0)
    if (occupations.length) {
      addSection('Perfil de participação por ocupação')
      addTable(['Ocupação', 'Participantes', '%'], occupations.map((item) => [
        item.occupation,
        String(item.count),
        formatPercentage(item.count, summary.total),
      ]), {
        1: { cellWidth: 29, halign: 'right' },
        2: { cellWidth: 20, halign: 'right' },
      })
    }

    if (entries.length) {
      addSection('Votos registrados')
      addTable(
        ['Participante', 'Ocupação / unidade', 'Eixo e tema(s) escolhido(s)'],
        entries.map((entry) => {
          const vote = getEntryVote(entry, form.options ?? [], form.mode)
          return [
            cleanText(entry.name),
            [getOccupation(entry), getSchool(entry)].join('\n'),
            vote.details === '—' ? vote.choice : `${vote.choice}\n${vote.details}`,
          ]
        }),
        {
          0: { cellWidth: 34 },
          1: { cellWidth: 54 },
        },
      )
    } else {
      addSection('Votos registrados')
      addTable(['Resultado'], [['Nenhum voto foi registrado nesta escuta.']])
    }
  } else {
    addSection('Contribuições recebidas')
    if (entries.length) {
      addTable(
        ['#', 'Participante e perfil', 'Ideia / tema', 'Para levar à roda'],
        entries.map((entry, index) => [
          String(entries.length - index),
          [cleanText(entry.name), getOccupation(entry), getSchool(entry), formatDateTime(entry.createdAt)].join('\n'),
          [cleanText(entry.theme), cleanText(entry.importance)].join('\n\n'),
          cleanText(entry.question),
        ]),
        {
          0: { cellWidth: 10, halign: 'center' },
        },
      )
    } else {
      addTable(['Contribuições'], [['Nenhuma contribuição foi registrada nesta escuta.']])
    }
  }

  drawFooter(pdf)
  pdf.save(getFilename(form.title))
  return pdf
}
