const controller =  require('../controllers/upload.controller');


module.exports = function(app) {
    app.post("/api/upload",  controller.uploadFile);
    app.post("/api/uploadMultiFiles",  controller.uploadMultiFiles);
    app.post("/api/items/uploadAttachment/:id",  controller.uploadItemFiles);
    app.post("/api/deleteAttachment",  controller.deleteAttachment); 
    app.post("/api/uploadAttachment/:types/:id",  controller.uploadAttachment);
    // app.get("/api/items/:id",  controller.getId);
    // app.post("/api/items/add", controller.addNew);
    // app.post("/api/items/update/:id", controller.update);
     app.post("/api/upload/getPDFConvertJson",  controller.getPDFConvertJson);

  
     app.post("/api/attachments/upload-so", controller.uploadSalesOrderAttachment);
app.delete("/api/attachments/delete-so/:id", controller.deleteSalesOrderAttachment);
app.get("/api/attachments/so/:document_no", controller.getSalesOrderAttachments);

app.post("/api/attachments/downloadAttachment", controller.downloadAttachment);
};
 