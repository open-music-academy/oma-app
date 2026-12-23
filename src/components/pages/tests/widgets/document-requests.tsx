import React, { useState } from 'react';
import { toast } from 'sonner';
import { Input } from '../../../input.tsx';
import { Button } from '../../../ui/button.tsx';
import { useService } from '../../../container-context.js';
import HttpClient from '../../../../api-clients/http-client.ts';
import { Sample } from '../sample.tsx';
import { Toolbar } from './widget-helpers.tsx';

// Fills the local database with document requests for the statistics (tests-controller.js)
export default function DocumentRequestsWidget() {
  const [year, setYear] = useState('2023');
  const httpClient = useService(HttpClient) as HttpClient;

  const handleGoClick = () => {
    httpClient.post(`/api/v1/tests/create-document-requests/${encodeURIComponent(year)}`).then(
      () => toast.success(`Document requests for ${year} created`),
      (error: unknown) => toast.error(`Creating document requests failed: ${String(error)}`)
    );
    toast.info('Creating document requests, this takes a while: the server logs each day');
  };

  return (
    <Sample title="DocumentRequests" source="src/server/tests-controller.js">
      <Toolbar>
        Create 10,000 document requests per day in the year
        <Input className="w-24" aria-label="Year" value={year} onChange={event => setYear(event.target.value)} />
        <Button onClick={handleGoClick}>Create</Button>
      </Toolbar>
    </Sample>
  );
}
