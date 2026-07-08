#target photoshop

var baseFolder = Folder.selectDialog("Select the qr-photoshop-automation folder");

if (baseFolder != null) {
    runBatchExport(baseFolder);
}

function runBatchExport(baseFolder) {
    var config = loadConfig(baseFolder);

    if (config == null) {
        alert("Could not load config.json.");
        return;
    }

    var psdFile = File(baseFolder + "/" + config.photoshop.templateFile);
    var qrFolder = Folder(baseFolder + "/" + config.output.qrFolder);
    var exportFolder = Folder(baseFolder + "/" + config.output.exportFolder);
    var logFile = File(baseFolder + "/" + config.output.logFile);

    ensureFolderExists(Folder(baseFolder + "/output"));
    ensureFolderExists(exportFolder);

    writeLog(logFile, "Starting Photoshop batch export...");
    writeLog(logFile, "Selected folder: " + baseFolder.fsName);

    if (!psdFile.exists) {
        alert("Could not find Photoshop template:\n\n" + psdFile.fsName);
        writeLog(logFile, "ERROR: Missing template file.");
        return;
    }

    if (!qrFolder.exists) {
        alert("Could not find QR folder:\n\n" + qrFolder.fsName);
        writeLog(logFile, "ERROR: Missing QR folder.");
        return;
    }

    var qrFiles = qrFolder.getFiles("*.png");

    if (qrFiles.length === 0) {
        alert("No PNG files found in:\n\n" + qrFolder.fsName);
        writeLog(logFile, "ERROR: No QR PNG files found.");
        return;
    }

    writeLog(logFile, "Found " + qrFiles.length + " QR file(s).");

    for (var i = 0; i < qrFiles.length; i++) {
        var qrFile = qrFiles[i];
        var codeName = decodeURI(qrFile.name).replace(".png", "");

        writeLog(logFile, "[" + (i + 1) + "/" + qrFiles.length + "] Exporting: " + codeName);

        var doc = app.open(psdFile);

        try {
            exportOneFile(doc, qrFile, codeName, exportFolder, config);
            writeLog(logFile, "SUCCESS: " + codeName);
        } catch (error) {
            writeLog(logFile, "ERROR on " + codeName + ": " + error.message);

            alert(
                "Something went wrong while exporting:\n\n" +
                codeName +
                "\n\nCheck output/export-log.txt for details."
            );

            doc.close(SaveOptions.DONOTSAVECHANGES);
            return;
        }

        doc.close(SaveOptions.DONOTSAVECHANGES);
    }

    writeLog(logFile, "Batch export complete.");
    alert("Done exporting " + qrFiles.length + " file(s)!");
}

function loadConfig(baseFolder) {
    var configFile = File(baseFolder + "/config.json");

    if (!configFile.exists) {
        alert("Could not find config.json in:\n\n" + baseFolder.fsName);
        return null;
    }

    configFile.open("r");
    var rawConfig = configFile.read();
    configFile.close();

    try {
        if (typeof JSON !== "undefined" && JSON.parse) {
            return JSON.parse(rawConfig);
        }

        return eval("(" + rawConfig + ")");
    } catch (error) {
        alert("config.json is not valid JSON:\n\n" + error.message);
        return null;
    }
}

function exportOneFile(doc, qrFile, codeName, exportFolder, config) {
    var placeholder = findLayerByName(doc, config.photoshop.placeholderLayerName);

    if (placeholder == null) {
        listAllLayers(doc);
        throw new Error("Could not find layer named " + config.photoshop.placeholderLayerName);
    }

    var bounds = placeholder.bounds;

    var left = bounds[0].as("px");
    var top = bounds[1].as("px");
    var right = bounds[2].as("px");
    var bottom = bounds[3].as("px");

    var targetWidth = right - left;
    var targetHeight = bottom - top;

    placeholder.visible = false;

    placeFile(qrFile);

    var qrLayer = doc.activeLayer;
    qrLayer.name = "QR_" + codeName;

    fitLayerToBox(qrLayer, left, top, targetWidth, targetHeight);

    var exportFile = File(exportFolder + "/" + codeName + ".png");

    var options = new PNGSaveOptions();
    doc.saveAs(exportFile, options, true, Extension.LOWERCASE);
}

function fitLayerToBox(layer, targetLeft, targetTop, targetWidth, targetHeight) {
    var bounds = layer.bounds;

    var layerWidth = bounds[2].as("px") - bounds[0].as("px");
    var layerHeight = bounds[3].as("px") - bounds[1].as("px");

    var scaleX = (targetWidth / layerWidth) * 100;
    var scaleY = (targetHeight / layerHeight) * 100;

    layer.resize(scaleX, scaleY, AnchorPosition.TOPLEFT);

    bounds = layer.bounds;

    var layerLeft = bounds[0].as("px");
    var layerTop = bounds[1].as("px");

    layer.translate(targetLeft - layerLeft, targetTop - layerTop);
}

function findLayerByName(parent, targetName) {
    for (var i = 0; i < parent.layers.length; i++) {
        var layer = parent.layers[i];
        var cleanedLayerName = cleanName(layer.name);

        if (cleanedLayerName === targetName) {
            return layer;
        }

        if (layer.typename === "LayerSet") {
            var found = findLayerByName(layer, targetName);

            if (found != null) {
                return found;
            }
        }
    }

    return null;
}

function cleanName(name) {
    return name.replace(/^\s+|\s+$/g, "");
}

function placeFile(file) {
    var desc = new ActionDescriptor();

    desc.putPath(charIDToTypeID("null"), file);
    desc.putEnumerated(
        charIDToTypeID("FTcs"),
        charIDToTypeID("QCSt"),
        charIDToTypeID("Qcsa")
    );

    executeAction(charIDToTypeID("Plc "), desc, DialogModes.NO);
}

function ensureFolderExists(folder) {
    if (!folder.exists) {
        folder.create();
    }
}

function writeLog(logFile, message) {
    logFile.open("a");
    logFile.writeln(new Date().toString() + " - " + message);
    logFile.close();
}

function listAllLayers(doc) {
    var outputFile = File(Folder.desktop + "/photoshop_layer_names.txt");

    outputFile.open("w");
    outputFile.writeln("Layers found in: " + doc.name);
    outputFile.writeln("-----------------------------------");

    writeLayers(doc, outputFile, "");

    outputFile.close();
}

function writeLayers(parent, outputFile, indent) {
    for (var i = 0; i < parent.layers.length; i++) {
        var layer = parent.layers[i];

        outputFile.writeln(indent + layer.name + " | Type: " + layer.typename);

        if (layer.typename === "LayerSet") {
            writeLayers(layer, outputFile, indent + "    ");
        }
    }
}