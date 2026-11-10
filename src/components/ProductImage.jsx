import { Image } from 'react-bootstrap';
import no_product_img from '../assets/no_product_img.png';

function Widget({rowParams}) {
    let imgRet = <Image className="ratio ratio-1x1" height={150} src={no_product_img.src} />
    if(rowParams[0] != undefined && rowParams[0]['URL_Imagen']) {
        imgRet = <Image className="ratio ratio-1x1" height={150}
                    src={"http://" + rowParams[0]['URL_Imagen']} 
                        onError={({ currentTarget }) => {
                            currentTarget.onerror = null; // prevents looping
                            currentTarget.src=no_product_img.src;
                        }}
                />;
    }
    return(
        imgRet
    );
}

export default Widget;