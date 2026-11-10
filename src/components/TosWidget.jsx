import { useStore } from '@nanostores/react';
import {Button} from 'react-bootstrap';
import {Modal} from 'react-bootstrap';
import { showTosModal } from './stores/dataStore';
import { setTosValue } from './stores/dataStore';
import { useEffect } from 'react';

function Widget() {
  const tosDialogStatusGlobal = useStore(showTosModal);
  useEffect(() => {
    if (tosDialogStatusGlobal != undefined) {
      setTosValue(true);
    } else {
      return null;
    }
  }, []); 
  return (
      <Modal show={tosDialogStatusGlobal === undefined? false : tosDialogStatusGlobal}>
        <Modal.Header>
          <Modal.Title>Modal heading</Modal.Title>
        </Modal.Header>
        <Modal.Body>Woohoo, you are reading this text in a modal!</Modal.Body>
        <Modal.Footer>
          <Button variant="secondary">
            Close
          </Button>
          <Button variant="primary" >
            Save Changes
          </Button>
        </Modal.Footer>
      </Modal>
  );
}

export default Widget;