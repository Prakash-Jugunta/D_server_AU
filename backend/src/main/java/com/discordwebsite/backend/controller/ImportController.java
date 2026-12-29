package com.discordwebsite.backend.controller;

import com.discordwebsite.backend.auth.CurrentUserService;
import com.discordwebsite.backend.dto.ImportPreviewRequest;
import com.discordwebsite.backend.dto.ImportPreviewView;
import com.discordwebsite.backend.importer.ImportPreviewService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/import")
public class ImportController {

    private final ImportPreviewService importPreviewService;
    private final CurrentUserService currentUserService;

    public ImportController(ImportPreviewService importPreviewService, CurrentUserService currentUserService) {
        this.importPreviewService = importPreviewService;
        this.currentUserService = currentUserService;
    }

    @PostMapping("/preview")
    public ImportPreviewView preview(@Valid @RequestBody ImportPreviewRequest request) {
        currentUserService.requireIdentity();
        return importPreviewService.preview(request.url());
    }
}
