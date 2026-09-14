<?php

namespace App\Services\Excel;

use ZipArchive;

/**
 * Lightweight RTL Excel (.xlsx) exporter without external dependencies.
 */
class RtlExcelExporter
{
    private int $rowIndex = 1;

    /** @var array<int, array{title: string, headers: array<int, string>, rows: array<int, array<int, mixed>>, widths?: array<int, float>}> */
    private array $sheets = [];

    public function addSheet(string $title, array $headers, array $rows, array $widths = []): self
    {
        $this->sheets[] = [
            'title' => $this->sanitizeSheetTitle($title),
            'headers' => $headers,
            'rows' => $rows,
            'widths' => $widths,
        ];

        return $this;
    }

    public function download(string $filename): void
    {
        if (! str_ends_with(strtolower($filename), '.xlsx')) {
            $filename .= '.xlsx';
        }

        $tempFile = tempnam(sys_get_temp_dir(), 'xlsx_');
        $zip = new ZipArchive();

        if ($zip->open($tempFile, ZipArchive::OVERWRITE) !== true) {
            throw new \RuntimeException('امکان ایجاد فایل اکسل وجود ندارد.');
        }

        $zip->addFromString('[Content_Types].xml', $this->contentTypesXml());
        $zip->addFromString('_rels/.rels', $this->rootRelsXml());
        $zip->addFromString('xl/workbook.xml', $this->workbookXml());
        $zip->addFromString('xl/_rels/workbook.xml.rels', $this->workbookRelsXml());
        $zip->addFromString('xl/styles.xml', $this->stylesXml());

        foreach ($this->sheets as $index => $sheet) {
            $sheetNumber = $index + 1;
            $zip->addFromString("xl/worksheets/sheet{$sheetNumber}.xml", $this->worksheetXml($sheet));
        }

        $zip->close();

        header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        header('Content-Disposition: attachment; filename="' . $filename . '"');
        header('Cache-Control: max-age=0');
        header('Pragma: public');

        readfile($tempFile);
        @unlink($tempFile);
        exit;
    }

    public function streamResponse(string $filename): \Symfony\Component\HttpFoundation\StreamedResponse
    {
        if (! str_ends_with(strtolower($filename), '.xlsx')) {
            $filename .= '.xlsx';
        }

        return response()->streamDownload(function () {
            $tempFile = tempnam(sys_get_temp_dir(), 'xlsx_');
            $zip = new ZipArchive();
            $zip->open($tempFile, ZipArchive::OVERWRITE);

            $zip->addFromString('[Content_Types].xml', $this->contentTypesXml());
            $zip->addFromString('_rels/.rels', $this->rootRelsXml());
            $zip->addFromString('xl/workbook.xml', $this->workbookXml());
            $zip->addFromString('xl/_rels/workbook.xml.rels', $this->workbookRelsXml());
            $zip->addFromString('xl/styles.xml', $this->stylesXml());

            foreach ($this->sheets as $index => $sheet) {
                $sheetNumber = $index + 1;
                $zip->addFromString("xl/worksheets/sheet{$sheetNumber}.xml", $this->worksheetXml($sheet));
            }

            $zip->close();
            readfile($tempFile);
            @unlink($tempFile);
        }, $filename, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    private function sanitizeSheetTitle(string $title): string
    {
        $title = preg_replace('/[\\\\\\/\\?\\*\\[\\]:]/', ' ', $title) ?: 'Sheet';
        return mb_substr(trim($title), 0, 31) ?: 'Sheet';
    }

    private function contentTypesXml(): string
    {
        $overrides = '';
        foreach ($this->sheets as $index => $sheet) {
            $num = $index + 1;
            $overrides .= '<Override PartName="/xl/worksheets/sheet' . $num . '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
        }

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            . '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            . '<Default Extension="xml" ContentType="application/xml"/>'
            . '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
            . '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
            . $overrides
            . '</Types>';
    }

    private function rootRelsXml(): string
    {
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            . '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
            . '</Relationships>';
    }

    private function workbookXml(): string
    {
        $sheetsXml = '';
        foreach ($this->sheets as $index => $sheet) {
            $num = $index + 1;
            $sheetsXml .= '<sheet name="' . $this->escape($sheet['title']) . '" sheetId="' . $num . '" r:id="rId' . $num . '"/>';
        }

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            . '<bookViews><workbookView rightToLeft="1"/></bookViews>'
            . '<sheets>' . $sheetsXml . '</sheets>'
            . '</workbook>';
    }

    private function workbookRelsXml(): string
    {
        $rels = '';
        $sheetCount = count($this->sheets);

        foreach ($this->sheets as $index => $sheet) {
            $num = $index + 1;
            $rels .= '<Relationship Id="rId' . $num . '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' . $num . '.xml"/>';
        }

        $styleRelId = $sheetCount + 1;
        $rels .= '<Relationship Id="rId' . $styleRelId . '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>';

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            . $rels
            . '</Relationships>';
    }

    private function stylesXml(): string
    {
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            . '<fonts count="4">'
            . '<font><sz val="11"/><color rgb="FF0F172A"/><name val="Calibri"/><family val="2"/></font>'
            . '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>'
            . '<font><b/><sz val="14"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>'
            . '<font><sz val="10"/><color rgb="FF475569"/><name val="Calibri"/><family val="2"/></font>'
            . '</fonts>'
            . '<fills count="5">'
            . '<fill><patternFill patternType="none"/></fill>'
            . '<fill><patternFill patternType="solid"><fgColor rgb="FF0369A1"/></patternFill></fill>'
            . '<fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/></patternFill></fill>'
            . '<fill><patternFill patternType="solid"><fgColor rgb="FF0C4A6E"/></patternFill></fill>'
            . '<fill><patternFill patternType="solid"><fgColor rgb="FF0284C7"/></patternFill></fill>'
            . '</fills>'
            . '<borders count="2">'
            . '<border><left/><right/><top/><bottom/><diagonal/></border>'
            . '<border>'
            . '<left style="thin"><color rgb="FFCBD5E1"/></left>'
            . '<right style="thin"><color rgb="FFCBD5E1"/></right>'
            . '<top style="thin"><color rgb="FFCBD5E1"/></top>'
            . '<bottom style="thin"><color rgb="FFCBD5E1"/></bottom>'
            . '<diagonal/>'
            . '</border>'
            . '</borders>'
            . '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
            . '<cellXfs count="6">'
            . '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1" applyBorder="1" applyFont="1"><alignment horizontal="right" vertical="center" readingOrder="2" wrapText="1"/></xf>'
            . '<xf numFmtId="0" fontId="1" fillId="4" borderId="1" xfId="0" applyAlignment="1" applyBorder="1" applyFont="1" applyFill="1"><alignment horizontal="center" vertical="center" readingOrder="2" wrapText="1"/></xf>'
            . '<xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyAlignment="1" applyBorder="1" applyFont="1" applyFill="1"><alignment horizontal="center" vertical="center" readingOrder="2" wrapText="1"/></xf>'
            . '<xf numFmtId="0" fontId="0" fillId="2" borderId="1" xfId="0" applyAlignment="1" applyBorder="1" applyFont="1" applyFill="1"><alignment horizontal="right" vertical="center" readingOrder="2" wrapText="1"/></xf>'
            . '<xf numFmtId="0" fontId="3" fillId="0" borderId="1" xfId="0" applyAlignment="1" applyBorder="1" applyFont="1"><alignment horizontal="right" vertical="center" readingOrder="2" wrapText="1"/></xf>'
            . '</cellXfs>'
            . '</styleSheet>';
    }

    /**
     * @param array{title: string, headers: array<int, string>, rows: array<int, array<int, mixed>>, widths?: array<int, float>} $sheet
     */
    private function worksheetXml(array $sheet): string
    {
        $headers = $sheet['headers'];
        $columnCount = max(count($headers), 1);
        $widths = $sheet['widths'] ?: array_fill(0, $columnCount, 18.0);

        $colsXml = '<cols>';
        for ($i = 0; $i < $columnCount; $i++) {
            $width = $widths[$i] ?? 18.0;
            $colsXml .= '<col min="' . ($i + 1) . '" max="' . ($i + 1) . '" width="' . $width . '" customWidth="1"/>';
        }
        $colsXml .= '</cols>';

        $this->rowIndex = 1;
        $rowsXml = '';
        $titleRowNum = $this->rowIndex;

        // Title row
        $rowsXml .= $this->buildRow([$sheet['title']], 2, false, $columnCount, 36);
        $rowsXml .= '<row r="' . $this->rowIndex++ . '" ht="8" customHeight="1"></row>';

        // Header row
        $rowsXml .= $this->buildRow($headers, 1, false, $columnCount, 30);

        // Data rows
        foreach ($sheet['rows'] as $rowIndex => $row) {
            $style = ($rowIndex % 2 === 1) ? 3 : 0;
            $rowsXml .= $this->buildRow($row, $style, false, $columnCount);
        }

        $lastCol = $this->columnLetter($columnCount);
        $mergeXml = '<mergeCells count="1"><mergeCell ref="A' . $titleRowNum . ':' . $lastCol . $titleRowNum . '"/></mergeCells>';

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            . '<sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews>'
            . $colsXml
            . '<sheetData>' . $rowsXml . '</sheetData>'
            . $mergeXml
            . '</worksheet>';
    }

    private function buildRow(array $cells, int $styleId, bool $mergeAcross, int $columnCount, int $height = 24): string
    {
        $rowNum = $this->rowIndex++;
        $row = '<row r="' . $rowNum . '" ht="' . $height . '" customHeight="1">';

        if ($mergeAcross && count($cells) === 1) {
            $colLetter = $this->columnLetter($columnCount);
            $row .= '<c r="A' . $rowNum . '" s="' . $styleId . '" t="inlineStr"><is><t>' . $this->escape($cells[0]) . '</t></is></c>';
            $row .= '</row>';
            return $row;
        }

        $padded = array_values($cells);
        while (count($padded) < $columnCount) {
            $padded[] = '';
        }

        foreach ($padded as $index => $value) {
            $col = $this->columnLetter($index + 1);
            $cellRef = $col . $rowNum;
            $cellStyle = is_numeric($value) && $value !== '' ? 0 : $styleId;
            $row .= $this->cellXml($cellRef, $value, $cellStyle);
        }

        $row .= '</row>';
        return $row;
    }

    private function cellXml(string $ref, mixed $value, int $styleId): string
    {
        if ($value === null || $value === '') {
            return '<c r="' . $ref . '" s="' . $styleId . '"/>';
        }

        if (is_numeric($value) && ! is_string($value)) {
            return '<c r="' . $ref . '" s="' . $styleId . '"><v>' . $value . '</v></c>';
        }

        if (is_numeric($value) && is_string($value) && preg_match('/^-?\d+(\.\d+)?$/', $value)) {
            return '<c r="' . $ref . '" s="' . $styleId . '"><v>' . $value . '</v></c>';
        }

        return '<c r="' . $ref . '" s="' . $styleId . '" t="inlineStr"><is><t>' . $this->escape((string) $value) . '</t></is></c>';
    }

    private function columnLetter(int $index): string
    {
        $letter = '';
        while ($index > 0) {
            $index--;
            $letter = chr(65 + ($index % 26)) . $letter;
            $index = intdiv($index, 26);
        }

        return $letter;
    }

    private function escape(string $value): string
    {
        return htmlspecialchars($value, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    }
}
