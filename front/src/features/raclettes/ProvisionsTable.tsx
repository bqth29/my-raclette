import type { ReactNode } from 'react';
import { Box, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { EmptyState, UserAvatar } from '../../components/common';
import type { CheeseType } from '../../constants/cheeses';
import type { Provisions, User } from '../../types';
import { formatEuros, hasProvisions, pluralize, sumProvisions } from '../../utils/raclette';

const numberFormat = new Intl.NumberFormat('fr-FR');
const grams = (n: number) => `${numberFormat.format(n)} g`;
const EMPTY = '–';
const amount = (n: number, format: (n: number) => string) => (n > 0 ? format(n) : EMPTY);

function CheeseLines({ byCheese, cheeses }: { byCheese: Record<string, number>; cheeses: CheeseType[] }) {
  const lines = cheeses.filter((c) => (byCheese[c.id] ?? 0) > 0);
  if (lines.length === 0) return <>{EMPTY}</>;
  return (
    <Stack spacing={0.25}>
      {lines.map((c) => (
        <Typography key={c.id} variant="body2">
          {c.label} : {grams(byCheese[c.id])}
        </Typography>
      ))}
    </Stack>
  );
}

function ProvisionCells({ provisions, cheeses }: { provisions?: Provisions; cheeses: CheeseType[] }) {
  return (
    <>
      <TableCell>
        <CheeseLines byCheese={provisions?.cheeses ?? {}} cheeses={cheeses} />
      </TableCell>
      <TableCell>{amount(provisions?.potatoesGrams ?? 0, grams)}</TableCell>
      <TableCell>{amount(provisions?.charcuterieGrams ?? 0, grams)}</TableCell>
      <TableCell>{amount(provisions?.vegetablesGrams ?? 0, grams)}</TableCell>
      <TableCell>{amount(provisions?.wineBottles ?? 0, (n) => pluralize(n, 'bouteille'))}</TableCell>
      <TableCell>{amount(provisions?.costCents ?? 0, formatEuros)}</TableCell>
    </>
  );
}

/** Version mobile d'une ligne du tableau : un intitulé et sa valeur par ligne, sans défilement horizontal. */
function ProvisionFields({ provisions, cheeses }: { provisions?: Provisions; cheeses: CheeseType[] }) {
  const fields: { label: string; value: ReactNode }[] = [
    { label: 'Fromages', value: <CheeseLines byCheese={provisions?.cheeses ?? {}} cheeses={cheeses} /> },
    { label: 'Pommes de terre', value: amount(provisions?.potatoesGrams ?? 0, grams) },
    { label: 'Charcuterie', value: amount(provisions?.charcuterieGrams ?? 0, grams) },
    { label: 'Légumes', value: amount(provisions?.vegetablesGrams ?? 0, grams) },
    { label: 'Vin', value: amount(provisions?.wineBottles ?? 0, (n) => pluralize(n, 'bouteille')) },
    { label: 'Coût', value: amount(provisions?.costCents ?? 0, formatEuros) },
  ];
  return (
    <Box component="dl" sx={{ m: 0, mt: 1.5, display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 2, rowGap: 0.75 }}>
      {fields.map(({ label, value }) => (
        <Box key={label} sx={{ display: 'contents' }}>
          <Typography component="dt" variant="body2" color="text.secondary">
            {label}
          </Typography>
          <Typography component="dd" variant="body2" sx={{ m: 0, textAlign: 'right' }}>
            {value}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

interface Props {
  participants: User[];
  /** Provisions par id d'utilisateur */
  provisions: Record<string, Provisions>;
  /** Liste complète des fromages de la raclette (par défaut + ajoutés) */
  cheeses: CheeseType[];
}

export function ProvisionsTable({ participants, provisions, cheeses }: Props) {
  const compact = useMediaQuery(useTheme().breakpoints.down('sm'));

  if (participants.every((u) => !hasProvisions(provisions[u.id]) && !u.diets?.length)) {
    return (
      <Paper>
        <EmptyState
          title="Aucune provision pour le moment"
          description="Dès qu'un participant ajoute ce qu'il apporte, le tableau se remplit pour tout le monde."
        />
      </Paper>
    );
  }

  const total = sumProvisions(participants.map((u) => provisions[u.id]).filter((p): p is Provisions => !!p));

  // Le tableau fait 800 px de large : sur téléphone (< 600 px), on passe à une carte par participant.
  if (compact) {
    return (
      <Stack component="ul" spacing={2} sx={{ listStyle: 'none', p: 0, m: 0 }} aria-label="Qui amène quoi ?">
        {participants.map((user) => (
          <Paper component="li" key={user.id} sx={{ p: 2 }}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <UserAvatar name={user.name} size={28} />
              <Box sx={{ minWidth: 0 }}>
                <Typography component="h3" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                  {user.name}
                </Typography>
                {!!user.diets?.length && (
                  <Typography variant="body2" color="error">
                    ⚠️ {user.diets.join(', ')}
                  </Typography>
                )}
              </Box>
            </Stack>
            <ProvisionFields provisions={provisions[user.id]} cheeses={cheeses} />
          </Paper>
        ))}
        <Paper component="li" sx={{ p: 2, bgcolor: 'action.hover', '& dd, & dt': { fontWeight: 600 } }}>
          <Typography component="h3" sx={{ fontWeight: 600 }}>
            Total
          </Typography>
          <ProvisionFields provisions={total} cheeses={cheeses} />
        </Paper>
      </Stack>
    );
  }

  return (
    <TableContainer component={Paper}>
      <Table aria-label="Qui amène quoi ?" sx={{ minWidth: 800 }}>
        <TableHead>
          <TableRow>
            <TableCell>Participant</TableCell>
            <TableCell>Fromages</TableCell>
            <TableCell>Pommes de terre</TableCell>
            <TableCell>Charcuterie</TableCell>
            <TableCell>Légumes</TableCell>
            <TableCell>Vin</TableCell>
            <TableCell>Coût</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {participants.map((user) => (
            <TableRow key={user.id} sx={{ verticalAlign: 'top' }}>
              <TableCell component="th" scope="row">
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <UserAvatar name={user.name} size={28} />
                  <Box>
                    {user.name}
                    {!!user.diets?.length && (
                      <Typography variant="body2" color="error">
                        ⚠️ {user.diets?.join(', ')}
                      </Typography>
                    )}
                  </Box>
                </Stack>
              </TableCell>
              <ProvisionCells provisions={provisions[user.id]} cheeses={cheeses} />
            </TableRow>
          ))}
          <TableRow sx={{ verticalAlign: 'top', bgcolor: 'action.hover', '& th, & td': { fontWeight: 600 } }}>
            <TableCell component="th" scope="row">
              Total
            </TableCell>
            <ProvisionCells provisions={total} cheeses={cheeses} />
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
  );
}
