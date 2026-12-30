import type { z } from 'zod';
import type { Request, Response, Router } from 'express';
import express from 'express';
import permissions from '../domain/permissions.ts';
import needsPermission from '../domain/needs-permission-middleware.ts';
import DocumentRatingService from '../services/document-rating-service.ts';
import needsAuthentication from '../domain/needs-authentication-middleware.ts';
import { validateBody, validateParams } from '../domain/validation-middleware.ts';
import { ratingParamsSchema, postRatingBodySchema } from '../domain/schemas/document-rating-schemas.ts';

const jsonParser = express.json();

class DocumentRatingController {
  static dependencies = [DocumentRatingService];

  documentRatingService: DocumentRatingService;

  constructor(documentRatingService: DocumentRatingService) {
    this.documentRatingService = documentRatingService;
  }

  async handleGetRatingsForContentManagement(_req: Request, res: Response) {
    const documentRatings = await this.documentRatingService.getAllDocumentRatings();
    return res.status(200).send({ documentRatings });
  }

  async handleGetRating(req: Request<z.infer<typeof ratingParamsSchema>>, res: Response) {
    const { documentId } = req.params;
    const rating = await this.documentRatingService.getRating({ documentId, user: req.user! });
    return res.status(200).send(rating);
  }

  async handlePostRating(
    req: Request<z.infer<typeof ratingParamsSchema>, unknown, z.infer<typeof postRatingBodySchema>>,
    res: Response
  ) {
    const { value } = req.body;
    const { documentId } = req.params;
    const documentRating = await this.documentRatingService.saveRating({ documentId, user: req.user!, value });
    return res.status(201).send({ documentRating });
  }

  async handleDeleteRating(req: Request<z.infer<typeof ratingParamsSchema>>, res: Response) {
    const { documentId } = req.params;
    const documentRating = await this.documentRatingService.deleteRating({ documentId, user: req.user! });
    return res.send({ documentRating });
  }

  registerApi(router: Router) {
    router.get(
      '/api/v1/document-ratings/content-management',
      needsPermission(permissions.MANAGE_PUBLIC_CONTENT),
      (req, res) => this.handleGetRatingsForContentManagement(req, res)
    );

    router.get(
      '/api/v1/document-ratings/:documentId/ratings',
      needsAuthentication(),
      validateParams(ratingParamsSchema),
      (req, res) => this.handleGetRating(req, res)
    );

    router.post(
      '/api/v1/document-ratings/:documentId/ratings',
      needsAuthentication(),
      jsonParser,
      validateParams(ratingParamsSchema),
      validateBody(postRatingBodySchema),
      (req, res) => this.handlePostRating(req, res)
    );

    router.delete(
      '/api/v1/document-ratings/:documentId/ratings',
      needsAuthentication(),
      validateParams(ratingParamsSchema),
      (req, res) => this.handleDeleteRating(req, res)
    );
  }
}

export default DocumentRatingController;
