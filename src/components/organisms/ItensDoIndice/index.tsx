import React, { useLayoutEffect, useMemo, useState } from "react";
import styled from "styled-components";
import { createPhotoSwatches } from "../../../constants/cores";
import {
  getItemNumber,
  getPrefix,
  MAX_ITEM_TEXT,
  MAX_ITEMS,
  MIN_ITEMS,
  type IndexItem,
} from "../../../constants/indice";
import { SYMBOL_COLORS } from "../../../constants/opcoesRetrospectiva";
import { getItemColor } from "../../../render/indice";
import {
  countIndexPhotos,
  useIndiceStore,
} from "../../../store/useIndiceStore";
import { getReadableColor } from "../../../utils/cor";
import { extractColors } from "../../../utils/paleta";
import {
  AmostraPadrao,
  Button,
  Icone,
  Input,
  MiniaturaDeBloco,
  MiniaturaDeFoto,
} from "../../atoms";
import { FaixaDeCores } from "../../molecules";
import { EnquadramentoDaMidia } from "../EnquadramentoDaMidia";

const THUMB_SIZE = 96;

interface ItensDoIndiceProps {
  openFilePicker: (target: number | null) => void;
}

interface DetalheProps extends ItensDoIndiceProps {
  item: IndexItem;
  index: number;
  onClose: () => void;
}

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const List = styled.ol`
  display: flex;
  flex-direction: column;
  gap: 6px;
  list-style: none;
`;

const OpenButton = styled.button`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0;
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.colors.ink};
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
`;

const Prefix = styled.span`
  width: 26px;
  text-align: left;
`;

const Thumb = styled.span<{ $color: string }>`
  position: relative;
  width: 44px;
  height: 44px;
  outline: 1px solid ${({ theme }) => theme.colors.muted};
  outline-offset: -1px;

  svg {
    position: absolute;
    top: 0;
    right: 0;
    padding: 2px;
    background-color: ${({ $color }) => $color};
    color: ${({ $color }) => getReadableColor($color)};
  }
`;

const Field = styled(Input)`
  flex: 1;
  min-width: 0;
  height: 44px;
`;

const RemoveButton = styled.button`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  margin: 0 -8px 0 -4px;
  padding: 0;
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.colors.ink};
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  &:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }
`;

const BackButton = styled(Button)`
  flex: 1;
  gap: 6px;
  padding: 0 6px;
  font-size: 0.75rem;
`;

const LinhaDoItem: React.FC<{
  item: IndexItem;
  index: number;
  onOpen: (id: number) => void;
}> = ({ item, index, onOpen }) => {
  const prefix = useIndiceStore((state) => state.prefix);
  const color = useIndiceStore((state) => getItemColor(state, item));
  const canRemove = useIndiceStore((state) => state.items.length > MIN_ITEMS);
  const setText = useIndiceStore((state) => state.setText);
  const removeItem = useIndiceStore((state) => state.removeItem);
  const number = getItemNumber(index);

  return (
    <Row as="li">
      <OpenButton
        type="button"
        aria-label={`Opções do item ${number}`}
        title={`Opções do item ${number}`}
        onClick={() => onOpen(item.id)}
      >
        <Prefix>{getPrefix(prefix, index) || number}</Prefix>
        <Thumb $color={color}>
          {item.photo ? (
            <MiniaturaDeFoto source={item.photo.source} size={THUMB_SIZE} />
          ) : (
            <MiniaturaDeBloco block={item.block} size={THUMB_SIZE} />
          )}
          <Icone name="ajustar" size="18px" />
        </Thumb>
      </OpenButton>
      <Field
        aria-label={`Texto do item ${number}`}
        placeholder="Texto"
        value={item.text}
        maxLength={MAX_ITEM_TEXT}
        autoComplete="off"
        onChange={(event) => setText(item.id, event.target.value)}
      />
      <RemoveButton
        type="button"
        aria-label={`Remover item ${number}`}
        title={
          canRemove
            ? `Remover item ${number}`
            : `A lista tem no mínimo ${MIN_ITEMS} linhas`
        }
        disabled={!canRemove}
        onClick={() => removeItem(item.id)}
      >
        <Icone name="remover" size="1.1rem" />
      </RemoveButton>
    </Row>
  );
};

const DetalheDoItem: React.FC<DetalheProps> = ({
  item,
  index,
  onClose,
  openFilePicker,
}) => {
  const { id, text, photo, framing, color } = item;
  const count = useIndiceStore((state) => state.items.length);
  const symbol = useIndiceStore((state) => state.symbol);
  const itemColor = useIndiceStore((state) => getItemColor(state, item));
  const { setFocus, setText, setColor, setFraming, setPhoto } =
    useIndiceStore.getState();
  const moveItem = useIndiceStore((state) => state.moveItem);
  const number = getItemNumber(index);
  const colors = useMemo(
    () => [
      ...(photo
        ? createPhotoSwatches([
            ...new Set([photo.color, ...extractColors(photo.source)]),
          ]).colors
        : []),
      ...SYMBOL_COLORS,
    ],
    [photo],
  );

  useLayoutEffect(() => {
    setFocus(id);
    return () => setFocus(null);
  }, [id, setFocus]);

  const photoLabel = photo ? "Trocar foto" : "Enviar foto";

  return (
    <Container role="group" aria-label={`Opções do item ${number}`}>
      <Row>
        <BackButton onClick={onClose}>
          <Icone name="voltar" size="1rem" />
          Item {number}
        </BackButton>
        <Button
          isSquare
          aria-label="Subir linha"
          title="Subir linha"
          disabled={index === 0}
          onClick={() => moveItem(id, -1)}
        >
          <Icone name="subir" size="1.1rem" />
        </Button>
        <Button
          isSquare
          aria-label="Descer linha"
          title="Descer linha"
          disabled={index === count - 1}
          onClick={() => moveItem(id, 1)}
        >
          <Icone name="descer" size="1.1rem" />
        </Button>
      </Row>
      <Row>
        <Field
          aria-label={`Texto do item ${number}`}
          placeholder="Texto"
          value={text}
          maxLength={MAX_ITEM_TEXT}
          autoComplete="off"
          onChange={(event) => setText(id, event.target.value)}
        />
        <Button
          isSquare
          variant={photo ? "secondary" : "primary"}
          aria-label={photoLabel}
          title={photoLabel}
          onClick={() => openFilePicker(id)}
        >
          <Icone name="imagemDeFundo" size="1.35rem" />
        </Button>
        {photo && (
          <Button
            isSquare
            aria-label="Voltar ao bloco de cor"
            title="Voltar ao bloco de cor"
            onClick={() => setPhoto(id, null)}
          >
            <Icone name="corFixa" size="1.35rem" />
          </Button>
        )}
      </Row>
      {photo && (
        <EnquadramentoDaMidia
          framing={framing}
          source={photo.source}
          ratio={1}
          onChange={(value) => setFraming(id, value)}
        />
      )}
      {symbol !== "nenhum" && (
        <FaixaDeCores
          label={`Cor do símbolo ${number}`}
          value={itemColor}
          selected={color}
          colors={colors}
          onChange={(value) => setColor(id, value)}
          leading={
            <AmostraPadrao
              label="Padrão da lista"
              icon="lista"
              isActive={color === null}
              onClick={() => setColor(id, null)}
            />
          }
        />
      )}
    </Container>
  );
};

export const ItensDoIndice: React.FC<ItensDoIndiceProps> = ({
  openFilePicker,
}) => {
  const items = useIndiceStore((state) => state.items);
  const addItem = useIndiceStore((state) => state.addItem);
  const [openId, setOpenId] = useState<number | null>(null);
  const openIndex = items.findIndex(({ id }) => id === openId);

  if (openIndex >= 0) {
    return (
      <DetalheDoItem
        key={openId}
        item={items[openIndex]}
        index={openIndex}
        openFilePicker={openFilePicker}
        onClose={() => setOpenId(null)}
      />
    );
  }

  return (
    <Container>
      <Row>
        <Button
          variant="primary"
          style={{ flex: 1 }}
          disabled={countIndexPhotos({ items }) >= MAX_ITEMS}
          onClick={() => openFilePicker(null)}
        >
          <Icone name="fotos" size="1.1rem" />
          Adicionar fotos
        </Button>
        <Button disabled={items.length >= MAX_ITEMS} onClick={addItem}>
          <Icone name="mais" size="1rem" />
          Linha
        </Button>
      </Row>
      <List aria-label={`Itens da lista, ${items.length} de ${MAX_ITEMS}`}>
        {items.map((item, index) => (
          <LinhaDoItem
            key={item.id}
            item={item}
            index={index}
            onOpen={setOpenId}
          />
        ))}
      </List>
    </Container>
  );
};
